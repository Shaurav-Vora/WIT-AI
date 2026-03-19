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

  // Get API key from storage
  const { geminiApiKey } = await chrome.storage.local.get(['geminiApiKey']);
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
  const prompt = `Define the following term, acronym, or phrase in plain English for someone unfamiliar with it.

Term: "${selectedText}"

Return:
- term: the exact term
- full: expanded form (if it's an acronym/abbreviation, otherwise repeat the term)
- definition: plain English explanation, max 2 sentences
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
