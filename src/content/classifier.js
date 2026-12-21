// Decides whether a channel-point redeem is junk.
// Shared by the Kick and Twitch adapters. Works in the browser (global) and in Node (tests).
(function (root) {
  'use strict';

  // Reward titles that are always junk: XP / bonus / boost style rewards from idle games.
  const BUILTIN_PATTERNS = [
    /\bxp\b/i,
    /\bexp\b/i,
    /b[oô]nus/i,
    /boost/i,
    /\+\s*\d+\s*%/,          // "+15%"
    /\d+\s*%\s*(de\s+)?\w/i, // "15% XP", "15% de ..."
    /idle\b/i,               // PokeIdle and other *idle games
    /\bidle/i,
    /multiplicador|multiplier/i,
    /\bcapture\b/i,
  ];

  const DEFAULTS = {
    burstWindowMs: 60_000,
    burstDistinctUsers: 3, // same reward by 3+ different people in the window
    burstTotal: 5,         // or 5+ redeems of it in the window
  };

  function normalizeTitle(title) {
    return String(title || '')
      .replace(/\s*\(\s*\d+\s*[hms]\s*\)\s*$/i, '') // "(10h)" duration suffix
      .replace(/\s+\d[\d.,]*\s*$/, '')             // trailing cost "1.000"
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function createClassifier(opts = {}) {
    const cfg = Object.assign({}, DEFAULTS, opts);
    let userKeywords = [];
    const history = new Map(); // normTitle -> [{t, user}]
    const learned = new Set(); // normTitle flagged by burst detection

    function setKeywords(list) {
      userKeywords = (list || [])
        .map((k) => String(k).trim().toLowerCase())
        .filter(Boolean);
    }

    function matchesPatterns(title) {
      const lower = title.toLowerCase();
      if (userKeywords.some((k) => lower.includes(k))) return 'keyword';
      if (BUILTIN_PATTERNS.some((re) => re.test(title))) return 'pattern';
      return null;
    }

    function recordAndCheckBurst(norm, user, now) {
      const list = (history.get(norm) || []).filter((e) => now - e.t <= cfg.burstWindowMs);
      list.push({ t: now, user: (user || '').toLowerCase() });
      history.set(norm, list);
      const distinct = new Set(list.map((e) => e.user)).size;
      if (distinct >= cfg.burstDistinctUsers || list.length >= cfg.burstTotal) {
        learned.add(norm);
      }
      return learned.has(norm);
    }

    // Returns { junk: boolean, reason: string|null }
    function classify({ title, user, now = Date.now() }) {
      const norm = normalizeTitle(title);
      if (!norm) return { junk: false, reason: null };
      const burst = recordAndCheckBurst(norm, user, now);
      const pat = matchesPatterns(title);
      if (pat) return { junk: true, reason: pat };
      if (burst) return { junk: true, reason: 'burst' };
      return { junk: false, reason: null };
    }

    function reset() {
      history.clear();
      learned.clear();
    }

    return { classify, setKeywords, reset, learned };
  }

  const api = { createClassifier, normalizeTitle, BUILTIN_PATTERNS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RF_Classifier = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
