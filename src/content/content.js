// Hides junk channel-point redeems in Kick and Twitch chats.
(function () {
  'use strict';

  const api = typeof browser !== 'undefined' ? browser : chrome;
  const { createClassifier, normalizeTitle } = globalThis.RF_Classifier;

  const DEFAULT_SETTINGS = { mode: 'spam', keywords: [] }; // mode: 'all' | 'spam' | 'every'
  let settings = Object.assign({}, DEFAULT_SETTINGS);

  const VERB_RE = /\s*(resgatou|redeemed|canjeó|canjeou|a récupéré|hat eingelöst|ha riscattato)\s+/i;

  // ---- Site adapters -------------------------------------------------------
  const ADAPTERS = {
    kick: {
      // Kick's chat is a virtual list: each row is an absolutely positioned [data-index] div.
      // We hide the row's children (not the row) so the list measures it as 0px tall.
      css: '[data-rf-hidden="1"] > * { display: none !important; }',
      rows(root) {
        return root.querySelectorAll('[data-index]');
      },
      key(row) {
        return row.getAttribute('data-index') + '|' + row.textContent.length + '|' + row.textContent.slice(0, 60);
      },
      parse(row) {
        if (!row.querySelector('svg[data-ds-icon="Bubbles"]')) return null;
        const titleEl = row.querySelector('p span.font-bold') || row.querySelector('p');
        const userEl = row.querySelector('button');
        const title = titleEl ? titleEl.textContent.trim() : '';
        if (!title) return null;
        return { title, user: userEl ? userEl.textContent.trim() : '' };
      },
    },
    twitch: {
      css: '[data-rf-hidden="1"] { display: none !important; }',
      rows(root) {
        return root.querySelectorAll('.chat-scrollable-area__message-container > *');
      },
      key(row) {
        return null; // Twitch does not recycle rows; identity is enough.
      },
      parse(row) {
        // Redeem rows carry the channel-points icon; the text lives in the user-notice line:
        // "<user> resgatou <reward title><cost>", e.g. "fulano resgatou Bônus +15% XP PokeIdle (10h)3.000"
        if (!row.querySelector('[class*="channel-points-reward"]')) return null;
        const box = row.querySelector('[data-test-selector="user-notice-line"]') || row;
        const text = box.textContent.replace(/\s+/g, ' ').trim().replace(/\s*\d[\d.,]*\s*$/, '');
        const m = text.split(VERB_RE);
        // split with a capture group -> [user, verb, rest]
        let user = '';
        let title = text;
        if (m.length >= 3) {
          user = m[0].trim();
          title = m.slice(2).join(' ').trim();
        }
        return { title, user };
      },
    },
  };

  const host = location.hostname;
  const adapter = host.endsWith('kick.com') ? ADAPTERS.kick : host.endsWith('twitch.tv') ? ADAPTERS.twitch : null;
  if (!adapter) return;

  const style = document.createElement('style');
  style.textContent = adapter.css;
  (document.head || document.documentElement).appendChild(style);

  const classifier = createClassifier();
  const seenByKey = new Map(); // kick: key -> verdict
  let seenByEl = new WeakMap(); // twitch: element -> verdict
  const hiddenKeys = new Set();
  let hiddenCount = 0;

  function shouldHide(v) {
    if (!v || !v.redeem) return false;
    if (settings.mode === 'all') return false;
    if (settings.mode === 'every') return true;
    return v.junk || classifier.learned.has(v.norm);
  }

  function verdictFor(row) {
    const key = adapter.key(row);
    if (key) {
      if (seenByKey.has(key)) return seenByKey.get(key);
    } else if (seenByEl.has(row)) {
      return seenByEl.get(row);
    }
    const parsed = adapter.parse(row);
    let v;
    if (!parsed) {
      v = { redeem: false };
    } else {
      const r = classifier.classify(parsed);
      v = { redeem: true, junk: r.junk, norm: normalizeTitle(parsed.title), id: key || Symbol() };
    }
    if (!v.redeem && !row.textContent.trim()) return v; // row not rendered yet: check again later
    if (key) {
      seenByKey.set(key, v);
      if (seenByKey.size > 3000) seenByKey.delete(seenByKey.keys().next().value);
    } else {
      seenByEl.set(row, v);
    }
    return v;
  }

  function apply(row) {
    const v = verdictFor(row);
    const hide = shouldHide(v);
    if (hide) {
      if (row.getAttribute('data-rf-hidden') !== '1') row.setAttribute('data-rf-hidden', '1');
      if (!hiddenKeys.has(v.id)) {
        hiddenKeys.add(v.id);
        hiddenCount++;
      }
    } else if (row.hasAttribute('data-rf-hidden')) {
      row.removeAttribute('data-rf-hidden');
    }
  }

  function scan() {
    for (const row of adapter.rows(document)) apply(row);
  }

  let scheduled = false;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      scan();
    });
  }

  const observer = new MutationObserver(scheduleScan);

  function start() {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    scan();
  }

  api.storage.sync.get(DEFAULT_SETTINGS).then(init, () => init(DEFAULT_SETTINGS));

  function init(s) {
    settings = Object.assign({}, DEFAULT_SETTINGS, s);
    classifier.setKeywords(settings.keywords);
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
  }

  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.mode) settings.mode = changes.mode.newValue || DEFAULT_SETTINGS.mode;
    if (changes.keywords) {
      settings.keywords = changes.keywords.newValue || [];
      classifier.setKeywords(settings.keywords);
      // Keywords changed: re-classify everything currently on screen.
      seenByKey.clear();
      seenByEl = new WeakMap();
    }
    scan();
  });

  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === 'rf-stats') {
      sendResponse({ site: adapter === ADAPTERS.kick ? 'Kick' : 'Twitch', hidden: hiddenCount });
    }
  });
})();
