(function () {
  'use strict';
  const api = typeof browser !== 'undefined' ? browser : chrome;
  const DEFAULTS = { mode: 'spam', keywords: [] };

  const radios = document.querySelectorAll('input[name="mode"]');
  const keywords = document.getElementById('keywords');
  const saved = document.getElementById('saved');
  const stats = document.getElementById('stats');

  api.storage.sync.get(DEFAULTS).then((s) => {
    for (const r of radios) r.checked = r.value === s.mode;
    keywords.value = (s.keywords || []).join('\n');
  });

  for (const r of radios) {
    r.addEventListener('change', () => api.storage.sync.set({ mode: r.value }));
  }

  document.getElementById('save').addEventListener('click', async () => {
    const list = keywords.value.split('\n').map((k) => k.trim()).filter(Boolean).slice(0, 100);
    await api.storage.sync.set({ keywords: list });
    saved.hidden = false;
    setTimeout(() => (saved.hidden = true), 1500);
  });

  async function refreshStats() {
    try {
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) return;
      const res = await api.tabs.sendMessage(tab.id, { type: 'rf-stats' });
      if (!res) return;
      stats.textContent = '';
      const b = document.createElement('b');
      b.textContent = String(res.hidden);
      stats.append(b, ` resgate${res.hidden === 1 ? '' : 's'} escondido${res.hidden === 1 ? '' : 's'} neste chat da ${res.site}.`);
    } catch (_) {
      // Not a Kick/Twitch tab: keep the default text.
    }
  }
  refreshStats();
  setInterval(refreshStats, 1000);
})();
