/* ── Jargon Decoder — content.js ── */
(function () {
  if (window.__jargonDecoderLoaded) return;
  window.__jargonDecoderLoaded = true;

  /* ── Inject styles ── */
  const style = document.createElement('style');
  style.textContent = `
    .jd-highlight {
      background: #ede9ff;
      color: #3d33a8;
      text-decoration: underline;
      text-decoration-color: #3d33a8;
      text-underline-offset: 2px;
      cursor: pointer;
      border-radius: 2px;
      padding: 0 1px;
    }
    .jd-tooltip {
      position: fixed;
      background: #1e1e2e;
      color: #e0e0f0;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      padding: 10px 14px;
      border-radius: 8px;
      max-width: 280px;
      z-index: 2147483647;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
      border: 1px solid rgba(255,255,255,0.1);
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .jd-tooltip.jd-visible {
      opacity: 1;
    }
    .jd-tooltip strong {
      color: #c8b6ff;
      font-weight: 700;
    }
    .jd-tooltip .jd-full {
      color: #a78bfa;
      font-size: 12px;
      display: block;
      margin-bottom: 4px;
    }
    .jd-tooltip .jd-def {
      color: #e0e0f0;
      margin-bottom: 4px;
    }
    .jd-tooltip .jd-ctx {
      color: rgba(255,255,255,0.4);
      font-size: 11px;
      font-style: italic;
    }
    .jd-inline-card {
      position: fixed;
      background: #1e1e2e;
      color: #e0e0f0;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      padding: 14px 16px;
      border-radius: 10px;
      max-width: 320px;
      min-width: 200px;
      z-index: 2147483647;
      box-shadow: 0 12px 40px rgba(0,0,0,0.6);
      border: 1px solid rgba(124,58,237,0.3);
      animation: jd-card-in 0.15s ease-out;
    }
    @keyframes jd-card-in {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .jd-inline-card .jd-card-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 6px;
    }
    .jd-inline-card .jd-card-term {
      font-weight: 700; color: #c8b6ff; font-size: 14px;
    }
    .jd-inline-card .jd-card-close, .jd-inline-card .jd-card-add {
      background: none; border: none; color: rgba(255,255,255,0.3);
      font-size: 16px; cursor: pointer; padding: 0 4px; line-height: 1;
    }
    .jd-inline-card .jd-card-close:hover, .jd-inline-card .jd-card-add:hover { color: #fff; }
    .jd-inline-card .jd-card-add.jd-added { color: #4ade80; cursor: default; }
    .jd-inline-card .jd-card-full {
      color: #a78bfa; font-size: 11px; margin-bottom: 6px; display: block;
    }
    .jd-inline-card .jd-card-def {
      color: #e0e0f0; margin-bottom: 6px; display: block;
    }
    .jd-inline-card .jd-card-ctx {
      color: rgba(255,255,255,0.35); font-size: 11px; font-style: italic; display: block;
    }
    .jd-inline-card .jd-card-loading {
      color: #a78bfa; font-size: 12px;
    }
    .jd-inline-card .jd-card-error {
      color: #f87171; font-size: 12px;
    }
    .jd-inline-card .jd-card-badge {
      display: inline-block; font-size: 9px; padding: 1px 6px; border-radius: 3px;
      background: rgba(124,58,237,0.2); border: 1px solid rgba(124,58,237,0.3);
      color: #a78bfa; margin-left: 6px; font-weight: 400; letter-spacing: 0.04em;
    }

    /* ── Glossary Sidebar ── */
    .jd-sidebar {
      position: fixed; top: 0; right: -360px; width: 350px; height: 100vh;
      background: #13131f; color: #e0e0f0;
      font-family: 'Segoe UI', system-ui, sans-serif;
      z-index: 2147483646; display: flex; flex-direction: column;
      box-shadow: -8px 0 40px rgba(0,0,0,0.6);
      border-left: 1px solid rgba(124,58,237,0.2);
      transition: right 0.25s cubic-bezier(0.16,1,0.3,1);
    }
    .jd-sidebar.jd-sidebar-open { right: 0; }
    .jd-sidebar-header {
      padding: 14px 16px; display: flex; align-items: center; justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,0.07); flex-shrink: 0;
    }
    .jd-sidebar-title {
      font-weight: 700; font-size: 14px; color: #c8b6ff;
      display: flex; align-items: center; gap: 8px;
    }
    .jd-sidebar-count {
      font-size: 10px; padding: 1px 7px; border-radius: 10px;
      background: rgba(124,58,237,0.2); border: 1px solid rgba(124,58,237,0.3);
      color: #a78bfa; font-weight: 600;
    }
    .jd-sidebar-close {
      background: none; border: none; color: rgba(255,255,255,0.3);
      font-size: 20px; cursor: pointer; padding: 0 4px; line-height: 1;
    }
    .jd-sidebar-close:hover { color: #fff; }
    .jd-sidebar-download, .jd-sidebar-share {
      background: rgba(34,197,94,0.15); border: 1px solid rgba(34,197,94,0.25);
      color: #4ade80; font-size: 11px; cursor: pointer;
      padding: 3px 10px; border-radius: 5px; font-weight: 600;
      white-space: nowrap;
    }
    .jd-sidebar-download:hover, .jd-sidebar-share:hover { background: rgba(34,197,94,0.25); }
    .jd-sidebar-share { background: rgba(59,130,246,0.15); border-color: rgba(59,130,246,0.25); color: #60a5fa; }
    .jd-sidebar-share:hover { background: rgba(59,130,246,0.25); }
    .jd-sidebar-body {
      flex: 1; overflow-y: auto; padding: 10px 12px;
    }
    .jd-sidebar-body::-webkit-scrollbar { width: 4px; }
    .jd-sidebar-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 4px; }
    .jd-sidebar-item {
      padding: 10px 12px; border-radius: 8px; margin-bottom: 6px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
      cursor: pointer; transition: background 0.12s, border-color 0.12s;
    }
    .jd-sidebar-item:hover {
      background: rgba(124,58,237,0.08); border-color: rgba(124,58,237,0.25);
    }
    .jd-sidebar-item-term {
      font-weight: 700; font-size: 13px; color: #c8b6ff; margin-bottom: 2px;
    }
    .jd-sidebar-item-full {
      font-size: 11px; color: #a78bfa; margin-bottom: 4px;
    }
    .jd-sidebar-item-def {
      font-size: 12px; color: rgba(255,255,255,0.6); line-height: 1.5;
    }
    .jd-sidebar-item-ctx {
      font-size: 11px; color: rgba(255,255,255,0.3); font-style: italic; margin-top: 4px;
    }
    .jd-sidebar-empty {
      text-align: center; color: rgba(255,255,255,0.2); font-size: 12px;
      padding: 40px 10px;
    }
  `;
  document.head.appendChild(style);

  /* ── Shared tooltip ── */
  const tooltip = document.createElement('div');
  tooltip.className = 'jd-tooltip';
  document.body.appendChild(tooltip);

  function showTooltip(info) {
    tooltip.innerHTML =
      `<strong>${info.term}</strong>` +
      (info.full ? `<span class="jd-full">${info.full}</span>` : '') +
      `<span class="jd-def">${info.definition}</span>` +
      (info.context ? `<span class="jd-ctx">${info.context}</span>` : '');
    tooltip.classList.add('jd-visible');
  }

  function hideTooltip() {
    tooltip.classList.remove('jd-visible');
  }

  function moveTooltip(e) {
    const pad = 12;
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    // clamp to viewport
    const rect = tooltip.getBoundingClientRect();
    if (x + rect.width > window.innerWidth)  x = window.innerWidth - rect.width - pad;
    if (y + rect.height > window.innerHeight) y = e.clientY - rect.height - pad;
    if (x < 0) x = pad;
    if (y < 0) y = pad;
    tooltip.style.left = x + 'px';
    tooltip.style.top  = y + 'px';
  }

  /* ── Highlight logic ── */
  const SKIP_TAGS = new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','CODE','PRE']);

  function highlightTermsInDOM(terms) {
    if (!terms || terms.length === 0) return;

    // build regex from all terms
    const escaped = terms.map(t => t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp('\\b(' + escaped.join('|') + ')\\b', 'gi');

    // map lowercase term → object
    const termMap = {};
    terms.forEach(t => { termMap[t.term.toLowerCase()] = t; });

    // track which terms have been highlighted (one per term)
    const highlighted = new Set();

    // content-priority tags — these are where jargon is used in context
    const CONTENT_TAGS = new Set([
      'P','LI','TD','TH','DD','DT','BLOCKQUOTE','FIGCAPTION','DETAILS','SUMMARY','SPAN','DIV','LABEL',
    ]);
    // container tags that signal main body content
    const CONTENT_CONTAINERS = new Set(['ARTICLE','MAIN','SECTION']);
    // tags to deprioritize (headers, nav, sidebars)
    const LOW_PRIORITY_TAGS = new Set(['H1','H2','H3','H4','H5','H6','NAV','HEADER','FOOTER','ASIDE']);

    // check if a text node sits inside main content (not a header/nav/sidebar)
    function isInContent(node) {
      let el = node.parentElement;
      let foundContentTag = false;
      while (el && el !== document.body) {
        const tag = el.tagName;
        // if we hit a low-priority ancestor, this is NOT content
        if (LOW_PRIORITY_TAGS.has(tag)) return false;
        if (CONTENT_TAGS.has(tag) || CONTENT_CONTAINERS.has(tag)) foundContentTag = true;
        el = el.parentElement;
      }
      return foundContentTag;
    }

    function walkAndHighlight(node, contentOnly) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (SKIP_TAGS.has(node.tagName)) return;
        if (node.classList && node.classList.contains('jd-highlight')) return;
        const children = Array.from(node.childNodes);
        children.forEach(c => walkAndHighlight(c, contentOnly));
        return;
      }

      if (node.nodeType !== Node.TEXT_NODE) return;
      const text = node.textContent;
      if (!pattern.test(text)) return;
      pattern.lastIndex = 0;

      // in the content-only pass, skip text nodes that aren't in main content
      if (contentOnly && !isInContent(node)) return;

      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let match;
      let modified = false;

      while ((match = pattern.exec(text)) !== null) {
        const key = match[0].toLowerCase();

        // text before match
        if (match.index > lastIndex) {
          frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }

        // already highlighted → leave as plain text
        if (highlighted.has(key)) {
          frag.appendChild(document.createTextNode(match[0]));
          lastIndex = pattern.lastIndex;
          continue;
        }

        // highlight this occurrence
        highlighted.add(key);
        modified = true;
        const span = document.createElement('span');
        span.className = 'jd-highlight';
        span.textContent = match[0];
        const info = termMap[key];

        span.addEventListener('mouseenter', () => { if (info) showTooltip(info); });
        span.addEventListener('mouseleave', hideTooltip);
        span.addEventListener('mousemove', moveTooltip);

        frag.appendChild(span);
        lastIndex = pattern.lastIndex;
      }

      if (lastIndex < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      // only replace the node if we actually highlighted something
      if (modified || lastIndex > 0) {
        node.parentNode.replaceChild(frag, node);
      }
    }

    // Pass 1: highlight inside main content (p, li, article, section…)
    walkAndHighlight(document.body, true);

    // Pass 2: any terms still unhighlighted → fall back to anywhere
    walkAndHighlight(document.body, false);
  }

  /* ── Clear logic ── */
  function clearHighlights() {
    document.querySelectorAll('.jd-highlight').forEach(span => {
      const textNode = document.createTextNode(span.textContent);
      span.parentNode.replaceChild(textNode, span);
    });
    document.body.normalize();
    hideTooltip();
  }

  /* ── Inline definition card (for right-click lookup) ── */
  let inlineCard = null;

  function removeInlineCard() {
    if (inlineCard) { inlineCard.remove(); inlineCard = null; }
  }

  function showInlineCard(term, content, fullResult = null) {
    removeInlineCard();
    const card = document.createElement('div');
    card.className = 'jd-inline-card';
    card.innerHTML = content;

    // Position near the selection
    const sel = window.getSelection();
    let x = window.innerWidth / 2 - 160;
    let y = window.innerHeight / 2 - 60;
    if (sel && sel.rangeCount > 0) {
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      x = rect.left;
      y = rect.bottom + 8;
    }
    // Clamp to viewport
    if (x + 320 > window.innerWidth) x = window.innerWidth - 330;
    if (x < 10) x = 10;
    if (y + 200 > window.innerHeight) y = y - 220;
    if (y < 10) y = 10;

    card.style.left = x + 'px';
    card.style.top = y + 'px';

    // Close button
    const closeBtn = card.querySelector('.jd-card-close');
    if (closeBtn) closeBtn.addEventListener('click', removeInlineCard);

    // Add to glossary button
    const addBtn = card.querySelector('.jd-card-add');
    if (addBtn && fullResult) {
      addBtn.addEventListener('click', () => {
        if (addBtn.classList.contains('jd-added')) return;
        
        // Highlight the specific right-clicked selection if available
        if (lastSelectionRange) {
          try {
            const span = document.createElement('span');
            span.className = 'jd-highlight';
            const frag = lastSelectionRange.extractContents();
            span.appendChild(frag);
            lastSelectionRange.insertNode(span);
            
            span.addEventListener('mouseenter', () => showTooltip(fullResult));
            span.addEventListener('mouseleave', hideTooltip);
            span.addEventListener('mousemove', moveTooltip);
          } catch (e) {
            highlightTermsInDOM([fullResult]);
          }
          lastSelectionRange = null;
        } else {
          highlightTermsInDOM([fullResult]);
        }

        addTermsToSidebar([fullResult]);
        if (!sidebar) createSidebar();
        if (!sidebar.classList.contains('jd-sidebar-open')) {
          sidebar.classList.add('jd-sidebar-open');
        }
        addBtn.innerHTML = '✓';
        addBtn.classList.add('jd-added');
        addBtn.title = "Added to Glossary";
      });
    }

    document.body.appendChild(card);
    inlineCard = card;

    // Click outside to dismiss
    setTimeout(() => {
      document.addEventListener('click', function handler(e) {
        if (inlineCard && !inlineCard.contains(e.target)) {
          removeInlineCard();
          document.removeEventListener('click', handler);
        }
      });
    }, 100);
  }

  /* ── Glossary Sidebar ── */
  let sidebar = null;
  let sidebarBody = null;
  let sidebarCount = null;
  let sidebarTerms = [];

  function createSidebar() {
    if (sidebar) return;
    sidebar = document.createElement('div');
    sidebar.className = 'jd-sidebar';
    sidebar.innerHTML =
      `<div class="jd-sidebar-header">` +
        `<span class="jd-sidebar-title">🔍 WIT AI Glossary <span class="jd-sidebar-count">0</span></span>` +
        `<div style="display:flex;gap:6px;align-items:center">` +
          `<button class="jd-sidebar-share" title="Share HTML as Reader View">🔗 Share</button>` +
          `<button class="jd-sidebar-download" title="Download Glossary">⬇ .doc</button>` +
          `<button class="jd-sidebar-close">×</button>` +
        `</div>` +
      `</div>` +
      `<div class="jd-sidebar-body"><div class="jd-sidebar-empty">No terms decoded yet.</div></div>`;
    document.body.appendChild(sidebar);
    sidebarBody = sidebar.querySelector('.jd-sidebar-body');
    sidebarCount = sidebar.querySelector('.jd-sidebar-count');
    sidebar.querySelector('.jd-sidebar-close').addEventListener('click', closeSidebar);
    sidebar.querySelector('.jd-sidebar-download').addEventListener('click', downloadGlossary);
    sidebar.querySelector('.jd-sidebar-share').addEventListener('click', shareAnnotatedHTML);
    // Slide in
    requestAnimationFrame(() => sidebar.classList.add('jd-sidebar-open'));
  }

  function closeSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove('jd-sidebar-open');
    setTimeout(() => { if (sidebar) { sidebar.remove(); sidebar = null; sidebarBody = null; sidebarCount = null; } }, 300);
  }

  function addTermsToSidebar(terms) {
    if (!sidebar) createSidebar();
    // Remove empty message
    const empty = sidebarBody.querySelector('.jd-sidebar-empty');
    if (empty) empty.remove();

    terms.forEach(t => {
      sidebarTerms.push(t);
      const item = document.createElement('div');
      item.className = 'jd-sidebar-item';
      item.innerHTML =
        `<div class="jd-sidebar-item-term">${t.term}</div>` +
        (t.full && t.full !== t.term ? `<div class="jd-sidebar-item-full">${t.full}</div>` : '') +
        `<div class="jd-sidebar-item-def">${t.definition}</div>` +
        (t.context ? `<div class="jd-sidebar-item-ctx">${t.context}</div>` : '');
      // Click to scroll to that highlight on the page (cycles through multiple)
      let cycleIndex = 0;
      item.addEventListener('click', () => {
        const spans = document.querySelectorAll('.jd-highlight');
        const matches = Array.from(spans).filter(span => span.textContent.toLowerCase() === t.term.toLowerCase());
        
        if (matches.length === 0) return;
        if (cycleIndex >= matches.length) cycleIndex = 0; // Wrap around
        
        const span = matches[cycleIndex];
        span.scrollIntoView({ behavior: 'smooth', block: 'center' });
        span.style.outline = '3px solid #7c3aed';
        span.style.outlineOffset = '2px';
        setTimeout(() => { span.style.outline = ''; span.style.outlineOffset = ''; }, 1500);
        
        cycleIndex++;
      });
      sidebarBody.appendChild(item);
    });
    if (sidebarCount) sidebarCount.textContent = sidebarTerms.length;
  }

  function shareAnnotatedHTML() {
    if (sidebarTerms.length === 0) return;
    
    // Choose content area: <main>, <article>, or failing that, <body>
    const targetEl = document.querySelector('main') || document.querySelector('article') || document.querySelector('[role="main"]') || document.body;
    let contentHtml = targetEl.cloneNode(true);
    
    // Clean up content HTML slightly (remove scripts/iframes)
    contentHtml.querySelectorAll('script, iframe, style, noscript, nav, header, footer, aside').forEach(n => n.remove());

    const pageTitle = document.title || 'Shared Document';
    const termsJson = JSON.stringify(sidebarTerms);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${pageTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;')} - WIT AI Export</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
      background: #fafafa;
    }
    .jd-highlight {
      background: #ede9ff;
      color: #3d33a8;
      text-decoration: underline;
      text-decoration-color: #3d33a8;
      text-underline-offset: 2px;
      cursor: help;
      border-radius: 2px;
      padding: 0 1px;
    }
    .jd-tooltip {
      position: fixed;
      background: #1e1e2e;
      color: #e0e0f0;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      padding: 10px 14px;
      border-radius: 8px;
      max-width: 280px;
      z-index: 999999;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
      border: 1px solid rgba(255,255,255,0.1);
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .jd-tooltip.jd-visible { opacity: 1; }
    .jd-tooltip strong { color: #c8b6ff; font-weight: 700; }
    .jd-tooltip .jd-full { color: #a78bfa; font-size: 12px; display: block; margin-bottom: 4px; }
    .jd-tooltip .jd-def { color: #e0e0f0; margin-bottom: 4px; display: block; }
    .jd-tooltip .jd-ctx { color: rgba(255,255,255,0.4); font-size: 11px; font-style: italic; }
    
    /* Document header */
    .wit-export-header {
      background: #ffffff;
      padding: 16px 20px;
      border-radius: 8px;
      margin-bottom: 30px;
      border: 1px solid #d1d1e0;
      box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }
    .wit-export-header h1 { margin: 0; font-size: 18px; color: #4a3a8a; }
    .wit-export-header p { margin: 4px 0 0 0; font-size: 13px; color: #666; }
    
    .wit-content {
      background: #ffffff;
      padding: 40px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 12px rgba(0,0,0,0.02);
    }
    img, video, canvas { max-width: 100%; height: auto; }
  </style>
</head>
<body>
  <div class="wit-export-header">
    <h1>${pageTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</h1>
    <p>Simplified via WIT AI Reader View</p>
  </div>
  
  <div class="wit-content">
    ${contentHtml.innerHTML}
  </div>

  <script>
    const terms = ${termsJson};
    const termMap = {};
    terms.forEach(t => { termMap[t.term.toLowerCase()] = t; });
    
    const tooltip = document.createElement('div');
    tooltip.className = 'jd-tooltip';
    document.body.appendChild(tooltip);

    function showTooltip(info) {
      tooltip.innerHTML =
        '<strong>' + info.term + '</strong>' +
        (info.full && info.full !== info.term ? '<span class="jd-full">' + info.full + '</span>' : '') +
        '<span class="jd-def">' + info.definition + '</span>' +
        (info.context ? '<span class="jd-ctx">' + info.context + '</span>' : '');
      tooltip.classList.add('jd-visible');
    }

    function hideTooltip() { tooltip.classList.remove('jd-visible'); }

    function moveTooltip(e) {
      const pad = 12;
      let x = e.clientX + pad;
      let y = e.clientY + pad;
      const rect = tooltip.getBoundingClientRect();
      if (x + rect.width > window.innerWidth) x = window.innerWidth - rect.width - pad;
      if (y + rect.height > window.innerHeight) y = e.clientY - rect.height - pad;
      if (x < 0) x = pad;
      if (y < 0) y = pad;
      tooltip.style.left = x + 'px';
      tooltip.style.top = y + 'px';
    }

    document.querySelectorAll('.jd-highlight').forEach(span => {
      const key = span.textContent.toLowerCase();
      const info = termMap[key];
      if (!info) return;
      span.addEventListener('mouseenter', () => showTooltip(info));
      span.addEventListener('mouseleave', hideTooltip);
      span.addEventListener('mousemove', moveTooltip);
    });
  </script>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pageTitle.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 40)}_WIT_Reader.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function downloadGlossary() {
    if (sidebarTerms.length === 0) return;
    const pageTitle = document.title || 'Untitled Page';
    const rows = sidebarTerms.map(t =>
      `<tr>` +
        `<td style="padding:8px 12px;border:1px solid #ddd;font-weight:bold;vertical-align:top;width:20%">${t.term}</td>` +
        `<td style="padding:8px 12px;border:1px solid #ddd;vertical-align:top;width:20%">${t.full || t.term}</td>` +
        `<td style="padding:8px 12px;border:1px solid #ddd;vertical-align:top">${t.definition}` +
          (t.context ? `<br><em style="color:#666;font-size:11px">${t.context}</em>` : '') +
        `</td>` +
      `</tr>`
    ).join('');

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>WIT AI Glossary</title></head>
      <body style="font-family:Segoe UI,Arial,sans-serif;padding:20px">
        <h1 style="color:#4a3a8a;margin-bottom:4px">WIT AI — Glossary</h1>
        <p style="color:#888;font-size:13px;margin-bottom:20px">Page: ${pageTitle}<br>Exported: ${new Date().toLocaleString()}<br>${sidebarTerms.length} term(s)</p>
        <table style="border-collapse:collapse;width:100%;font-size:13px">
          <tr style="background:#f0ecff">
            <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Term</th>
            <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Full Form</th>
            <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Definition & Context</th>
          </tr>
          ${rows}
        </table>
        <p style="color:#aaa;font-size:10px;margin-top:20px">Generated by WIT AI — What Is That? AI</p>
      </body></html>`;

    const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WIT_AI_Glossary_${pageTitle.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 40)}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function clearSidebar() {
    sidebarTerms = [];
    if (sidebarBody) {
      sidebarBody.innerHTML = '<div class="jd-sidebar-empty">No terms decoded yet.</div>';
      if (sidebarCount) sidebarCount.textContent = '0';
    }
  }

  /* ── Message listener ── */
  let lastSelectionRange = null;
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'highlight') {
      clearHighlights();
      clearSidebar();
      highlightTermsInDOM(msg.terms);
      addTermsToSidebar(msg.terms);
      sendResponse({ ok: true });
    } else if (msg.action === 'highlight-add') {
      highlightTermsInDOM(msg.terms);
      addTermsToSidebar(msg.terms);
      sendResponse({ ok: true });
    } else if (msg.action === 'clear') {
      clearHighlights();
      closeSidebar();
      sendResponse({ ok: true });
    } else if (msg.action === 'sidebar-toggle') {
      if (sidebar) { closeSidebar(); } else { createSidebar(); if (sidebarTerms.length === 0 && msg.terms) addTermsToSidebar(msg.terms); }
      sendResponse({ ok: true });
    } else if (msg.action === 'show-inline') {
      if (msg.loading) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          lastSelectionRange = sel.getRangeAt(0).cloneRange();
        }
        showInlineCard(msg.term,
          `<div class="jd-card-header"><span class="jd-card-term">${msg.term}</span><button class="jd-card-close">×</button></div>` +
          `<span class="jd-card-loading">Looking it up…</span>`);
      } else if (msg.error) {
        showInlineCard(msg.term,
          `<div class="jd-card-header"><span class="jd-card-term">${msg.term}</span><button class="jd-card-close">×</button></div>` +
          `<span class="jd-card-error">${msg.error}</span>`);
      } else if (msg.result) {
        const r = msg.result;
        showInlineCard(msg.term,
          `<div class="jd-card-header">` +
            `<div><span class="jd-card-term">${r.term}</span><span class="jd-card-badge">WIT AI</span></div>` +
            `<div><button class="jd-card-add" title="Add to Glossary">+</button><button class="jd-card-close">×</button></div>` +
          `</div>` +
          (r.full && r.full !== r.term ? `<span class="jd-card-full">${r.full}</span>` : '') +
          `<span class="jd-card-def">${r.definition}</span>` +
          (r.context ? `<span class="jd-card-ctx">${r.context}</span>` : ''),
          r
        );
      }
      sendResponse({ ok: true });
    }
  });
})();
