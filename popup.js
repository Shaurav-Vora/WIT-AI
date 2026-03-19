/* ── Jargon Decoder — popup.js ── */

const statusEl   = document.getElementById('status');
const apiKeyEl   = document.getElementById('apiKey');
const audienceEl = document.getElementById('audience');

function setStatus(msg, type = '') {
  statusEl.textContent = msg;
  statusEl.className = type;
}

function setBadge(count) {
  chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#7c3aed' });
}

/* ── Cache helpers ── */
function cacheKey(url, audience) {
  try {
    const u = new URL(url);
    return 'jd_cache_' + audience + '_' + u.hostname + u.pathname;
  } catch { return null; }
}

async function getCached(key) {
  if (!key) return null;
  return new Promise(resolve => {
    chrome.storage.local.get([key], res => {
      const entry = res[key];
      if (!entry) return resolve(null);
      // expire after 24 hours
      if (Date.now() - entry.ts > 86400000) return resolve(null);
      resolve(entry.terms);
    });
  });
}

function setCache(key, terms) {
  if (!key) return;
  chrome.storage.local.set({ [key]: { terms, ts: Date.now() } });
}

/* ── Load saved settings on open ── */
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['geminiApiKey', 'autoDecode', 'audience'], (res) => {
    if (res.geminiApiKey) apiKeyEl.value = res.geminiApiKey;
    if (res.autoDecode) document.getElementById('autoDecodeToggle').checked = true;
    if (res.audience) audienceEl.value = res.audience;
  });
});

/* ── Auto-decode toggle ── */
document.getElementById('autoDecodeToggle').addEventListener('change', (e) => {
  const enabled = e.target.checked;
  chrome.storage.local.set({ autoDecode: enabled });
  setStatus(enabled ? 'Auto-decode enabled ⚡' : 'Auto-decode disabled', 'success');
});

/* ── Save key ── */
document.getElementById('saveKeyBtn').addEventListener('click', () => {
  const key = apiKeyEl.value.trim();
  if (!key) { setStatus('Please enter an API key.', 'error'); return; }
  chrome.storage.local.set({ geminiApiKey: key }, () => {
    setStatus('API key saved ✓', 'success');
  });
});

/* ── Decode (with cache) ── */
document.getElementById('decodeBtn').addEventListener('click', () => runDecoder(false));
document.getElementById('redecodeBtn').addEventListener('click', () => runDecoder(true));
audienceEl.addEventListener('change', () => chrome.storage.local.set({ audience: audienceEl.value }));

async function runDecoder(bypassCache = false) {
  /* 1 — Get key */
  const key = apiKeyEl.value.trim();
  if (!key) { setStatus('Save your Gemini API key first.', 'error'); return; }

  /* 2 — Get active tab */
  let tab;
  try {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = t;
    if (!tab?.id) throw new Error('No active tab found.');
  } catch (e) {
    setStatus('Cannot access the active tab: ' + e.message, 'error');
    return;
  }

  /* 3 — Inject content script */
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    });
  } catch (e) {
    setStatus('Cannot inject into this page (restricted URL).', 'error');
    return;
  }

  /* 4 — Check cache */
  const audience = audienceEl.value;
  const ck = cacheKey(tab.url, audience);

  if (!bypassCache) {
    const cached = await getCached(ck);
    if (cached && cached.length > 0) {
      setStatus(`⚡ Loaded ${cached.length} term(s) from cache`, 'success');
      setBadge(cached.length);
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'highlight', terms: cached });
      } catch (e) {
        setStatus('Failed to highlight cached terms: ' + e.message, 'error');
      }
      return;
    }
  }

  /* 5 — Extract visible text */
  setStatus('Extracting page text…', 'loading');
  let pageText;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const SKIP = new Set(['SCRIPT','STYLE','NOSCRIPT','IFRAME','SVG','CANVAS']);
        const BOILERPLATE = new Set(['NAV','HEADER','FOOTER','ASIDE']);
        const BOILERPLATE_CLASSES = /cookie|banner|sidebar|nav|menu|footer|header|popup|modal|widget|advertisement|promo/i;

        const collect = (root, skipBoilerplate) => {
          const chunks = [];
          const walk = (node) => {
            if (node.nodeType === Node.TEXT_NODE) {
              const t = node.textContent.trim();
              if (t) chunks.push(t);
              return;
            }
            if (node.nodeType !== Node.ELEMENT_NODE) return;
            if (SKIP.has(node.tagName)) return;
            if (skipBoilerplate && BOILERPLATE.has(node.tagName)) return;
            if (skipBoilerplate && BOILERPLATE_CLASSES.test(node.className || '')) return;
            const style = window.getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;
            for (const child of node.childNodes) walk(child);
          };
          walk(root);
          return chunks.join(' ');
        };

        // Try main/article first for focused content
        const main = document.querySelector('main') || document.querySelector('article') || document.querySelector('[role="main"]');
        if (main) {
          const text = collect(main, true);
          if (text.length > 200) return text.substring(0, 3000);
        }

        // Fallback: full body but still skip boilerplate
        const full = collect(document.body, true);
        if (full.length > 200) return full.substring(0, 3000);

        // Last resort: everything
        return collect(document.body, false).substring(0, 3000);
      },
    });
    pageText = results?.[0]?.result;
    if (!pageText) { setStatus('No visible text found on this page.', 'error'); return; }
  } catch (e) {
    setStatus('Failed to read page text: ' + e.message, 'error');
    return;
  }

  /* 6 — Stream from Gemini API */
  setStatus('Asking Gemini to decode jargon…', 'loading');
  const prompt = `You are a jargon decoder. Analyze this webpage text and find all acronyms, abbreviations, buzzwords, and insider terms that a ${audience} might not understand.

Text:
---
${pageText}
---

For each term return:
- term: exact string as it appears in the text
- full: expanded form
- definition: plain English explanation for a ${audience}, max 2 sentences
- context: one sentence on how it is used here

Skip common everyday words. If no jargon found, return empty terms array.`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:streamGenerateContent?alt=sse&key=${key}`;

  let resp;
  try {
    resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              terms: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    term:       { type: 'STRING' },
                    full:       { type: 'STRING' },
                    definition: { type: 'STRING' },
                    context:    { type: 'STRING' },
                  },
                  required: ['term', 'full', 'definition', 'context'],
                },
              },
            },
            required: ['terms'],
          },
        },
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      setStatus(`Gemini API error ${resp.status}: ${errBody.substring(0, 200)}`, 'error');
      return;
    }
  } catch (e) {
    setStatus('Network error calling Gemini: ' + e.message, 'error');
    return;
  }

  /* 7 — Read SSE stream and highlight incrementally */
  // Clear existing highlights before streaming starts
  try { await chrome.tabs.sendMessage(tab.id, { action: 'clear' }); } catch {}

  let accumulated = '';
  let sentCount = 0;
  const allTerms = [];
  // Regex to extract complete term objects from partial JSON
  const termObjRe = /\{\s*"term"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"\s*,\s*"full"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"\s*,\s*"definition"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"\s*,\s*"context"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"\s*\}/g;

  try {
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      // SSE lines: "data: {json}\n\n"
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) accumulated += text;
        } catch { /* partial JSON chunk, ignore */ }
      }

      // Try to extract complete term objects from accumulated text
      let match;
      termObjRe.lastIndex = 0;
      const newTerms = [];
      while ((match = termObjRe.exec(accumulated)) !== null) {
        const termObj = {
          term: match[1].replace(/\\"/g, '"'),
          full: match[2].replace(/\\"/g, '"'),
          definition: match[3].replace(/\\"/g, '"'),
          context: match[4].replace(/\\"/g, '"'),
        };
        newTerms.push(termObj);
      }

      // If we found new terms beyond what we've already sent
      if (newTerms.length > sentCount) {
        const batch = newTerms.slice(sentCount);
        sentCount = newTerms.length;
        allTerms.push(...batch);
        setStatus(`Streaming… ${sentCount} term(s) found`, 'loading');
        try {
          await chrome.tabs.sendMessage(tab.id, { action: 'highlight-add', terms: batch });
        } catch { /* tab may have closed */ }
      }
    }
  } catch (e) {
    setStatus('Stream error: ' + e.message, 'error');
    return;
  }

  /* 8 — Final parse fallback (in case regex missed anything) */
  try {
    let raw = accumulated.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.terms) && parsed.terms.length > allTerms.length) {
      const extra = parsed.terms.slice(allTerms.length);
      allTerms.push(...extra);
      await chrome.tabs.sendMessage(tab.id, { action: 'highlight-add', terms: extra });
    }
  } catch { /* accumulated text wasn't valid JSON, stream terms are all we have */ }

  if (allTerms.length === 0) {
    setStatus('No jargon found on this page.', 'success');
    return;
  }

  /* 9 — Cache all terms */
  setCache(ck, allTerms);
  setBadge(allTerms.length);
  setStatus(`Done — highlighted ${allTerms.length} term(s) ✓`, 'success');
}

/* ── Clear ── */
document.getElementById('clearBtn').addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) await chrome.tabs.sendMessage(tab.id, { action: 'clear' });
    setBadge(0);
    setStatus('Highlights cleared.', 'success');
  } catch (e) {
    setStatus('Could not clear: ' + e.message, 'error');
  }
});

/* ── Sidebar toggle ── */
document.getElementById('sidebarBtn').addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tab.id, { action: 'sidebar-toggle' });
  } catch (e) {
    setStatus('Could not toggle sidebar: ' + e.message, 'error');
  }
});