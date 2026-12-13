/* Home page: seasons, the play/publisher switch, and the game board. */
(function () {
  var h = window.gameHelpers, cfg = window.TABLEMCW || {};
  var view = 'play';
  var games = null;

  /* Seasons */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.season-tab'));
  var img = document.getElementById('season-img');
  var rule = document.getElementById('season-rule');
  var panel = document.getElementById('season-panel');
  function pick(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
    });
    img.src = t.getAttribute('data-src');
    img.alt = t.getAttribute('data-alt');
    rule.textContent = t.getAttribute('data-rule');
    panel.setAttribute('aria-labelledby', t.id);
    if (focus) t.focus();
  }
  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      pick(tabs[(k + d + tabs.length) % tabs.length], true);
    });
  });
  tabs.forEach(function (t) { var i = new Image(); i.src = t.getAttribute('data-src'); });

  /* Play / publisher switch */
  var featured = document.getElementById('featured-action');
  function setView(v) {
    view = v;
    document.querySelectorAll('.toggle button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-view') === v ? 'true' : 'false');
    });
    if (featured) {
      featured.textContent = featured.getAttribute('data-' + v + '-text');
      var href = featured.getAttribute('data-' + v + '-href');
      featured.href = href;
      if (/^https?:/.test(href)) { featured.target = '_blank'; } else { featured.removeAttribute('target'); }
    }
    if (games) renderBoard();
  }
  document.querySelectorAll('.toggle button').forEach(function (b) {
    b.addEventListener('click', function () { setView(b.getAttribute('data-view')); });
  });

  /* Board */
  var board = document.getElementById('board');
  function footLabel(g) {
    if (view === 'pub') {
      if (g.stage === 'Pitching') return g.sell_sheet ? 'View the sell sheet' : 'Request a demo';
      return 'View the game';
    }
    return g.button_play || 'View the game';
  }
  function card(g) {
    var a = h.el('a', 'gcard');
    a.href = h.pageUrl(g);
    var src = h.safeUrl(g.card_image);
    if (src) {
      var art = h.el('div', 'art'), im = h.el('img');
      im.src = src; im.alt = ''; im.loading = 'lazy';
      im.onerror = function () { art.remove(); };
      art.appendChild(im); a.appendChild(art);
    }
    var b = h.el('div', 'gbody');
    var status = view === 'pub' ? (g.status_publisher || g.status_play) : g.status_play;
    var hide = (cfg.HIDE_STATUS || []).map(function (t) { return t.toLowerCase(); });
    if (status && hide.indexOf(status.trim().toLowerCase()) > -1) status = '';
    if (status) {
      var s = h.el('span', 'status', status);
      s.style.color = h.stageColor(g.stage);
      b.appendChild(s);
    }
    b.appendChild(h.el('b', 'gname', g.name));
    if (g.tagline) b.appendChild(h.el('span', 'tagline', g.tagline));
    var facts = h.chips(g);
    if (facts.length) {
      var f = h.el('p', 'facts-line');
      facts.forEach(function (t) { f.appendChild(h.el('span', null, t)); });
      b.appendChild(f);
    }
    a.appendChild(b);
    a.appendChild(h.el('div', 'foot', footLabel(g) + ' →'));
    return a;
  }
  function columns() {
    var cols = (cfg.STAGES || []).map(function (s) { return { name: s.name, color: s.color, games: [] }; });
    games.forEach(function (g) {
      var col = cols.filter(function (c) { return c.name === g.stage; })[0];
      if (col) col.games.push(g);
    });
    return cols;
  }
  function renderBoard() {
    board.innerHTML = '';
    columns().forEach(function (col) {
      var sec = h.el('section', 'shelf-col');
      sec.setAttribute('aria-label', col.name);
      var st = h.el('h3', 'stage');
      st.style.background = col.color;
      st.appendChild(h.el('span', null, col.name));
      sec.appendChild(st);
      var lane = h.el('div', 'lane');
      if (!col.games.length) lane.appendChild(h.el('div', 'lane-empty', 'Nothing here right now'));
      col.games.forEach(function (g) { lane.appendChild(card(g)); });
      sec.appendChild(lane);
      board.appendChild(sec);
    });
    board.setAttribute('aria-busy', 'false');
  }
  function skeleton() {
    (cfg.STAGES || []).forEach(function (s) {
      var sec = h.el('section', 'shelf-col');
      var st = h.el('h3', 'stage'); st.style.background = s.color;
      st.appendChild(h.el('span', null, s.name));
      sec.appendChild(st);
      var lane = h.el('div', 'lane'); lane.appendChild(h.el('div', 'skeleton'));
      sec.appendChild(lane); board.appendChild(sec);
    });
  }

  skeleton();
  window.loadGames().then(function (list) {
    games = list;
    renderBoard();
    var sel = document.getElementById('pub-game');
    if (sel) {
      var pitching = list.filter(function (g) { return g.stage === 'Pitching'; });
      pitching.slice().reverse().forEach(function (g) {
        var o = h.el('option', null, g.name); o.value = g.name;
        sel.insertBefore(o, sel.firstChild);
      });
      sel.selectedIndex = 0;
    }
  }).catch(function (e) {
    console.error(e);
    board.innerHTML = '';
    board.appendChild(h.el('p', null, 'The game list couldn’t load right now. Please refresh the page.'));
  });
})();
