const AI_SITES = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Claude', url: 'https://claude.ai/new' },
  { name: 'Gemini', url: 'https://gemini.google.com/app' },
  { name: 'Grok', url: 'https://grok.com/' }
];

const container = document.getElementById('framesContainer');
const input = document.getElementById('input');
const btnSend = document.getElementById('btnSend');

const frames = [];

// ── Build phone frames ─────────────────────────────
AI_SITES.forEach((site, i) => {
  const phone = document.createElement('div');
  phone.className = 'phone-frame';
  phone.draggable = true;
  phone.dataset.index = i;
  phone.innerHTML = `
    <div class="phone-header">
      <span class="status-dot" id="dot-${i}"></span>
      <span class="site-name">${site.name}</span>
      <button class="btn-reload" data-index="${i}" title="Reload">&#x21bb;</button>
    </div>
  `;

  const iframe = document.createElement('iframe');
  iframe.src = site.url;
  iframe.setAttribute('allow', 'clipboard-read; clipboard-write');
  iframe.id = `frame-${i}`;

  iframe.addEventListener('load', () => {
    document.getElementById(`dot-${i}`).classList.add('loaded');
  });

  phone.appendChild(iframe);
  container.appendChild(phone);

  frames.push({ iframe, site, phone });
});

// ── Drag & drop reorder ────────────────────────────
let dragSrcEl = null;

container.addEventListener('dragstart', (e) => {
  const phone = e.target.closest('.phone-frame');
  if (!phone) return;
  dragSrcEl = phone;
  phone.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  // Cover iframes during drag so they don't steal events
  document.querySelectorAll('.phone-frame iframe').forEach(f => {
    f.style.pointerEvents = 'none';
  });
});

container.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const phone = e.target.closest('.phone-frame');
  if (!phone || phone === dragSrcEl) return;

  // Clear all drag-over states
  container.querySelectorAll('.phone-frame').forEach(p => p.classList.remove('drag-over'));
  phone.classList.add('drag-over');
});

container.addEventListener('dragleave', (e) => {
  const phone = e.target.closest('.phone-frame');
  if (phone) phone.classList.remove('drag-over');
});

container.addEventListener('drop', (e) => {
  e.preventDefault();
  const dropTarget = e.target.closest('.phone-frame');
  if (!dropTarget || !dragSrcEl || dropTarget === dragSrcEl) return;

  // Swap positions in DOM
  const allCards = [...container.querySelectorAll('.phone-frame')];
  const fromIdx = allCards.indexOf(dragSrcEl);
  const toIdx = allCards.indexOf(dropTarget);

  if (fromIdx < toIdx) {
    container.insertBefore(dragSrcEl, dropTarget.nextSibling);
  } else {
    container.insertBefore(dragSrcEl, dropTarget);
  }

  // Also swap in frames array to keep send order synced
  const fi = frames.findIndex(f => f.phone === dragSrcEl);
  const ti = frames.findIndex(f => f.phone === dropTarget);
  [frames[fi], frames[ti]] = [frames[ti], frames[fi]];
});

container.addEventListener('dragend', () => {
  container.querySelectorAll('.phone-frame').forEach(p => {
    p.classList.remove('dragging', 'drag-over');
  });
  document.querySelectorAll('.phone-frame iframe').forEach(f => {
    f.style.pointerEvents = '';
  });
  dragSrcEl = null;
});

// ── Reload buttons ─────────────────────────────────
container.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-reload');
  if (!btn) return;
  const idx = frames.findIndex(f => f.phone.contains(btn));
  if (idx === -1) return;
  const dot = frames[idx].phone.querySelector('.status-dot');
  dot.classList.remove('loaded');
  frames[idx].iframe.src = frames[idx].site.url;
});

// ── Auto-resize textarea ───────────────────────────
input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 120) + 'px';
});

// ── Send message ───────────────────────────────────
btnSend.addEventListener('click', sendMessage);

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    sendMessage();
  }
});

async function sendMessage() {
  const text = input.value.trim();
  if (!text) return;

  btnSend.disabled = true;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const allFrames = await chrome.webNavigation.getAllFrames({ tabId: tab.id });

  for (const f of frames) {
    f.phone.classList.add('sending');

    const matchingFrame = allFrames.find(frame =>
      frame.url && frame.url.includes(new URL(f.site.url).hostname)
    );

    if (matchingFrame) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, frameIds: [matchingFrame.frameId] },
          func: injectText,
          args: [text]
        });
      } catch (e) {
        console.error(`Failed to send to ${f.site.name}:`, e);
      }
    }

    setTimeout(() => f.phone.classList.remove('sending'), 800);
  }

  input.value = '';
  input.style.height = 'auto';
  btnSend.disabled = false;
  input.focus();
}

// ── This function runs inside the AI iframe ────────
function injectText(text) {
  const host = window.location.hostname;

  function setNativeValue(el, value) {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype, 'value'
    )?.set;
    if (setter) setter.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function insertEditable(el, value) {
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand('insertText', false, value);
  }

  function clickSend(selectors, delay = 500) {
    setTimeout(() => {
      for (const sel of selectors) {
        const btn = document.querySelector(sel);
        if (btn && !btn.disabled) { btn.click(); return; }
      }
    }, delay);
  }

  // ── ChatGPT ──
  if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) {
    const el =
      document.querySelector('#prompt-textarea') ||
      document.querySelector('[contenteditable="true"]') ||
      document.querySelector('textarea');
    if (!el) return;
    el.focus();
    if (el.getAttribute('contenteditable') === 'true') {
      insertEditable(el, text);
    } else {
      setNativeValue(el, text);
    }
    clickSend([
      '[data-testid="send-button"]',
      'button[aria-label*="Send"]',
      'form button[type="submit"]'
    ]);
  }

  // ── Claude ──
  else if (host.includes('claude.ai')) {
    const el =
      document.querySelector('.ProseMirror[contenteditable="true"]') ||
      document.querySelector('[contenteditable="true"]') ||
      document.querySelector('textarea');
    if (!el) return;
    el.focus();
    if (el.getAttribute('contenteditable') === 'true') {
      insertEditable(el, text);
    } else {
      setNativeValue(el, text);
    }
    clickSend([
      'button[aria-label="Send Message"]',
      'button[aria-label*="Send"]',
      '[data-testid="send-button"]',
      'form button[type="button"]'
    ]);
  }

  // ── Gemini ──
  else if (host.includes('gemini.google.com')) {
    const el =
      document.querySelector('.ql-editor') ||
      document.querySelector('[contenteditable="true"]') ||
      document.querySelector('rich-textarea [contenteditable]') ||
      document.querySelector('textarea');
    if (!el) return;
    el.focus();
    if (el.getAttribute('contenteditable') === 'true') {
      insertEditable(el, text);
    } else {
      setNativeValue(el, text);
    }
    clickSend([
      '[aria-label="Send message"]',
      'button.send-button',
      '.send-button-container button'
    ]);
  }

  // ── Grok (Tiptap/ProseMirror) ──
  else if (host.includes('grok.com')) {
    const el =
      document.querySelector('.tiptap[contenteditable="true"]') ||
      document.querySelector('.ProseMirror[contenteditable="true"]') ||
      document.querySelector('[contenteditable="true"]') ||
      document.querySelector('textarea');
    if (!el) return;
    el.focus();
    if (el.getAttribute('contenteditable') === 'true') {
      insertEditable(el, text);
    } else {
      setNativeValue(el, text);
    }
    setTimeout(() => {
      const selectors = [
        '[aria-label="Submit"]',
        '[aria-label="Send"]',
        '[aria-label="Send message"]',
        '[data-testid="send-button"]',
        'button[type="submit"]',
      ];
      let clicked = false;
      for (const sel of selectors) {
        const btn = document.querySelector(sel);
        if (btn) {
          const target = btn.closest('button') || btn;
          if (!target.disabled) { target.click(); clicked = true; break; }
        }
      }
      if (!clicked) {
        el.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
          bubbles: true, cancelable: true
        }));
      }
    }, 500);
  }
}
