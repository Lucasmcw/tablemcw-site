/* Loads the games list: the published Google Sheet first, and the backup
   copy in data/games.csv if the Sheet can't be reached. Nothing to edit here. */
(function () {
  var cfg = window.TABLEMCW || {};

  function parseCSV(text) {
    var rows = [], row = [], cell = '', i = 0, q = false;
    text = String(text).replace(/^﻿/, '');
    while (i < text.length) {
      var ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else { q = false; }
        } else { cell += ch; }
      } else if (ch === '"') { q = true; }
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else { cell += ch; }
      i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ''; }); });
  }

  function toGames(text) {
    var rows = parseCSV(text);
    if (rows.length < 2) throw new Error('No rows');
    var head = rows[0].map(function (h) { return h.trim().toLowerCase().replace(/\s+/g, '_'); });
    if (head.indexOf('id') < 0 || head.indexOf('name') < 0 || head.indexOf('stage') < 0) throw new Error('Missing columns');
    var stages = (cfg.STAGES || []).map(function (s) { return s.name.toLowerCase(); });
    return rows.slice(1).map(function (r) {
      var g = {};
      head.forEach(function (h, k) { g[h] = (r[k] || '').trim(); });
      return g;
    }).filter(function (g) {
      return g.id && g.name && !/^(no|false|hide|hidden)$/i.test(g.show || '');
    }).map(function (g) {
      var k = stages.indexOf((g.stage || '').toLowerCase());
      if (k >= 0) g.stage = cfg.STAGES[k].name;
      g.order = parseFloat(g.order) || 999;
      return g;
    }).sort(function (a, b) { return a.order - b.order; });
  }

  function fetchText(url, ms) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (t) clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.text(); });
  }

  document.querySelectorAll('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });
  document.querySelectorAll('[data-contact]').forEach(function (n) { n.textContent = cfg.CONTACT_EMAIL || ''; });

  var cache = null;
  window.loadGames = function () {
    if (cache) return cache;
    var backup = function () { return fetchText('/data/games.csv', 8000).then(toGames); };
    cache = cfg.SHEET_CSV_URL
      ? fetchText(cfg.SHEET_CSV_URL, 6000).then(toGames).catch(function (e) {
          console.warn('Games Sheet unavailable, using backup copy.', e); return backup();
        })
      : backup();
    return cache;
  };

  window.gameHelpers = {
    stageColor: function (name) {
      var s = (cfg.STAGES || []).filter(function (x) { return x.name === name; })[0];
      return s ? s.color : '#5E6660';
    },
    pageUrl: function (g) { return '/games/' + encodeURIComponent(g.id); },
    chips: function (g) {
      var out = [];
      if (g.players) out.push(/player/i.test(g.players) ? g.players : g.players + (g.players === '1' ? ' player' : ' players'));
      if (g.time) out.push(g.time);
      if (g.ages) out.push('Ages ' + g.ages.replace(/^ages\s*/i, ''));
      return out;
    },
    el: function (tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    },
    safeUrl: function (u) {
      u = (u || '').trim();
      return /^(https?:\/\/|\/(?!\/))/i.test(u) ? u : '';
    }
  };
})();
