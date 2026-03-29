/* ── WIT AI — background.js (Service Worker) ── */

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'wit-lookup',
    title: 'WIT: What is "%s"?',
    contexts: ['selection'],
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'wit-lookup' || !info.selectionText || !tab?.id) return;

  const selectedText = info.selectionText.trim();
  if (!selectedText) return;

  // Get API key and audience from storage
  const { geminiApiKey, audience } = await chrome.storage.local.get(['geminiApiKey', 'audience']);
  if (!geminiApiKey) {
    // Inject a quick error message into the page
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        alert('WIT AI: Please set your Gemini API key in the extension popup first.');
      },
    });
    return;
  }

  // Inject content script to ensure it's loaded
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    });
  } catch { return; }

  // Show loading state on the page
  chrome.tabs.sendMessage(tab.id, {
    action: 'show-inline',
    term: selectedText,
    loading: true,
  });

  // Call Gemini for a quick single-term lookup
  const aud = audience || 'newcomer';
  const prompt = `Define the following term, acronym, or phrase in plain English for a ${aud}.

Term: "${selectedText}"

Return:
- term: the exact term
- full: expanded form (if it's an acronym/abbreviation, otherwise repeat the term)
- definition: plain English explanation for a ${aud}, max 2 sentences
- context: one sentence on what domain/field this term belongs to`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${geminiApiKey}`;

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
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
      }),
    });

    if (!resp.ok) {
      chrome.tabs.sendMessage(tab.id, { action: 'show-inline', term: selectedText, error: 'API error ' + resp.status });
      return;
    }

    const data = await resp.json();
    let raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      chrome.tabs.sendMessage(tab.id, { action: 'show-inline', term: selectedText, error: 'Empty response' });
      return;
    }
    raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const result = JSON.parse(raw);

    chrome.tabs.sendMessage(tab.id, {
      action: 'show-inline',
      term: selectedText,
      result,
    });
  } catch (e) {
    chrome.tabs.sendMessage(tab.id, {
      action: 'show-inline',
      term: selectedText,
      error: e.message,
    });
  }
});

/* ── Auto-decode on navigation ── */
const autoDecodeInProgress = new Set();

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only trigger when page finishes loading
  if (changeInfo.status !== 'complete') return;
  // Skip restricted URLs
  if (!tab.url || tab.url.startsWith('chrome') || tab.url.startsWith('edge') || tab.url.startsWith('about') || tab.url.startsWith('devtools')) return;
  // Skip if already decoding this tab
  if (autoDecodeInProgress.has(tabId)) return;

  // Check if auto-decode is enabled
  const { autoDecode, geminiApiKey, audience } = await chrome.storage.local.get(['autoDecode', 'geminiApiKey', 'audience']);
  if (!autoDecode || !geminiApiKey) return;

  const aud = audience || 'newcomer';

  // Check cache first
  try {
    const u = new URL(tab.url);
    const ck = 'jd_cache_' + aud + '_' + u.hostname + u.pathname;
    const res = await chrome.storage.local.get([ck]);
    const entry = res[ck];
    if (entry && entry.terms && entry.terms.length > 0 && (Date.now() - entry.ts < 86400000)) {
      // Cache hit — inject and highlight instantly
      await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
      await chrome.tabs.sendMessage(tabId, { action: 'highlight', terms: entry.terms });
      chrome.action.setBadgeText({ text: String(entry.terms.length), tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#7c3aed', tabId });
      return;
    }
  } catch { /* URL parse error or injection error, continue to decode */ }

  // No cache — run full decode
  autoDecodeInProgress.add(tabId);
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });

    // Extract text
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const SKIP = new Set(['SCRIPT','STYLE','NOSCRIPT','IFRAME','SVG','CANVAS']);
        const BOILERPLATE = new Set(['NAV','HEADER','FOOTER','ASIDE']);
        const BP_CLASS = /cookie|banner|sidebar|nav|menu|footer|header|popup|modal|widget|advertisement|promo/i;
        const collect = (root, skipBP) => {
          const chunks = [];
          const walk = (n) => {
            if (n.nodeType === Node.TEXT_NODE) { const t = n.textContent.trim(); if (t) chunks.push(t); return; }
            if (n.nodeType !== Node.ELEMENT_NODE) return;
            if (SKIP.has(n.tagName)) return;
            if (skipBP && BOILERPLATE.has(n.tagName)) return;
            if (skipBP && BP_CLASS.test(n.className || '')) return;
            const s = window.getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden') return;
            for (const c of n.childNodes) walk(c);
          };
          walk(root); return chunks.join(' ');
        };
        const main = document.querySelector('main') || document.querySelector('article') || document.querySelector('[role="main"]');
        if (main) { const t = collect(main, true); if (t.length > 200) return t.substring(0, 3000); }
        const full = collect(document.body, true);
        if (full.length > 200) return full.substring(0, 3000);
        return collect(document.body, false).substring(0, 3000);
      },
    });

    const pageText = results?.[0]?.result;
    if (!pageText || pageText.length < 50) return;

    // Call Gemini
    const prompt = `You are a jargon decoder. Analyze this webpage text and find all acronyms, abbreviations, buzzwords, and insider terms that a ${aud} might not understand.\n\nText:\n---\n${pageText}\n---\n\nFor each term return:\n- term: exact string as it appears in the text\n- full: expanded form\n- definition: plain English explanation for a ${aud}, max 2 sentences\n- context: one sentence on how it is used here\n\nSkip common everyday words. If no jargon found, return empty terms array.`;

    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              terms: { type: 'ARRAY', items: { type: 'OBJECT', properties: { term: { type: 'STRING' }, full: { type: 'STRING' }, definition: { type: 'STRING' }, context: { type: 'STRING' } }, required: ['term','full','definition','context'] } }
            },
            required: ['terms'],
          },
        },
      }),
    });

    if (!resp.ok) return;
    const data = await resp.json();
    let raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return;
    raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(raw);
    const terms = parsed.terms;
    if (!Array.isArray(terms) || terms.length === 0) return;

    // Cache
    const u = new URL(tab.url);
    const ck = 'jd_cache_' + aud + '_' + u.hostname + u.pathname;
    chrome.storage.local.set({ [ck]: { terms, ts: Date.now() } });

    // Highlight
    await chrome.tabs.sendMessage(tabId, { action: 'highlight', terms });
    chrome.action.setBadgeText({ text: String(terms.length), tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#7c3aed', tabId });
  } catch { /* page closed or restricted */ }
  finally { autoDecodeInProgress.delete(tabId); }
});
