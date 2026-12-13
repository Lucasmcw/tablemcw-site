/* Game page: fills /games/<id> from the games list. Nothing to edit here. */
(function () {
  var h = window.gameHelpers, cfg = window.TABLEMCW || {};
  var $ = function (id) { return document.getElementById(id); };

  var m = location.pathname.match(/\/games\/([^\/?#]+)/);
  var id = m ? decodeURIComponent(m[1]).replace(/\.html$/, '') : new URLSearchParams(location.search).get('id');

  function row(label, value) {
    if (!value) return;
    var tr = h.el('tr');
    var th = h.el('th', null, label); th.scope = 'row';
    tr.appendChild(th); tr.appendChild(h.el('td', null, value));
    $('g-glance').appendChild(tr);
  }

  function render(g) {
    document.title = g.name + ' — TableMCW';
    var desc = document.querySelector('meta[name="description"]');
    if (desc && g.tagline) desc.content = g.tagline;

    // Lets css/site.css give a game its own look, e.g. [data-game="acres"] .btn
    document.body.setAttribute('data-game', g.id);
    var isAcres = g.id === 'acres';

    var pitching = g.stage === 'Pitching';
    var published = g.stage === 'Published';

    $('g-name').textContent = g.name;
    $('g-tagline').textContent = g.tagline || '';

    var actions = $('g-actions');
    var buy = h.safeUrl(g.buy_link);
    var sheet = h.safeUrl(g.sell_sheet);
    if (buy) {
      var b = h.el('a', 'btn btn-gold', g.button_play || 'Buy it');
      b.href = buy; b.target = '_blank'; b.rel = 'noopener';
      actions.appendChild(b);
    }
    if (!published) {
      var d = h.el('a', buy ? 'btn btn-line' : 'btn btn-gold', 'Book an online demo');
      d.href = '#request';
      actions.appendChild(d);
    }
    var rules = h.safeUrl(g.rules_link);
    if (rules) {
      var ru = h.el('a', 'btn btn-line', 'Read the rules');
      ru.href = rules; ru.target = '_blank'; ru.rel = 'noopener';
      actions.appendChild(ru);
    }
    var video = h.safeUrl(g.video_link);
    if (video) {
      var vi = h.el('a', 'btn btn-line', 'Watch how to play');
      vi.href = video; vi.target = '_blank'; vi.rel = 'noopener';
      actions.appendChild(vi);
    }
    var bgg = h.safeUrl(g.bgg_link);
    if (bgg) {
      var bg = h.el('a', 'btn btn-line', 'BoardGameGeek');
      bg.href = bgg; bg.target = '_blank'; bg.rel = 'noopener';
      actions.appendChild(bg);
    }
    if (sheet) {
      var s = h.el('a', 'btn btn-line', 'Open the sell sheet');
      s.href = sheet; s.target = '_blank'; s.rel = 'noopener';
      actions.appendChild(s);
    }

    var pageImg = h.safeUrl(g.page_image);
    var pic = sheet || pageImg || h.safeUrl(g.card_image);
    if (pic) {
      $('g-figure').hidden = false;
      // A cut-out picture (like a box shot) sits on the dark band without a frame.
      if (!sheet && pageImg) $('g-figure').classList.add('is-cutout');
      $('g-figure-img').src = pic;
      $('g-figure-img').alt = sheet ? g.name + ' sell sheet' : g.name;
      $('g-figure-link').href = pic;
      $('g-figure-cap').textContent = sheet ? 'Sell Sheet' : '';
      $('g-figure-cap').hidden = !sheet;
    }

    (cfg.STAGES || []).forEach(function (st) {
      var n = h.el('div', 'g-step', st.name);
      if (st.name === g.stage) { n.className += ' is-here'; n.style.background = st.color; n.setAttribute('aria-current', 'step'); }
      $('g-steps').appendChild(n);
    });
    if (isAcres) {
      // The log truck parks above the stage the game has reached.
      var at = (cfg.STAGES || []).map(function (st) { return st.name; }).indexOf(g.stage);
      if (at > -1) {
        var truck = h.el('img', 'g-truck');
        truck.src = '/assets/acres/truck-ink.webp'; truck.alt = ''; truck.width = 320; truck.height = 175;
        truck.style.gridColumn = String(at + 1);
        $('g-steps').appendChild(truck);
      }
    }

    var steps = (g.how_to_play || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (steps.length) {
      $('g-how-wrap').hidden = false;
      steps.forEach(function (line, k) {
        var parts = line.split('|');
        var title = parts.length > 1 ? parts[0].trim() : '';
        var text = (parts.length > 1 ? parts.slice(1).join('|') : parts[0]).trim();
        var isWin = /^win/i.test(title);
        var li = h.el('li');
        li.appendChild(h.el('span', 'num' + (isWin ? ' win' : ''), isWin ? '★' : String(k + 1)));
        var div = h.el('div');
        if (title) { div.appendChild(h.el('b', null, title + '.')); div.appendChild(document.createTextNode(' ')); }
        div.appendChild(document.createTextNode(text));
        li.appendChild(div);
        $('g-how').appendChild(li);
      });
    }
    if (g.pitch) { $('g-about-wrap').hidden = false; $('g-about').textContent = g.pitch; }
    if (isAcres) $('g-acres-verbs').hidden = false;

    row('Players', g.players);
    row('Play time', g.time);
    row('Ages', g.ages);
    row('Components', g.components);
    row('Mechanisms', g.mechanisms);
    row('Prototype', g.prototype);
    var st = pitching ? g.status_publisher : g.status_play;
    var hide = (cfg.HIDE_STATUS || []).map(function (t) { return t.toLowerCase(); });
    if (st && hide.indexOf(st.trim().toLowerCase()) > -1) st = '';
    row('Stage', [g.stage, st].filter(Boolean).join(' · '));

    var photos = (g.photos || '').split(/[\r\n,]+/).map(h.safeUrl).filter(Boolean);
    if (photos.length) {
      $('g-gallery-wrap').hidden = false;
      photos.forEach(function (src) {
        var a = h.el('a'); a.href = src; a.target = '_blank'; a.rel = 'noopener';
        var im = h.el('img'); im.src = src; im.alt = g.name; im.loading = 'lazy';
        a.appendChild(im); $('g-gallery').appendChild(a);
      });
    }

    if (!published) {
      $('request').hidden = false;
      $('g-form-game').value = g.name;
      var form = document.querySelector('form[data-form="game-request"]');
      form.setAttribute('data-subject', g.name + ': request from tablemcw.com');
      $('g-form-p').textContent = 'Tell me who you are and I’ll set up an online demo of ' + g.name +
        ' with bots at a time that works for you, or send a prototype copy.';
    }

    $('game-loading').hidden = true;
    $('game').hidden = false;
  }

  function missing() {
    $('game-loading').hidden = true;
    $('game-missing').hidden = false;
    document.title = 'Game not found — TableMCW';
  }

  window.loadGames().then(function (list) {
    var g = list.filter(function (x) { return x.id === id; })[0];
    if (g) render(g); else missing();
  }).catch(function (e) { console.error(e); missing(); });
})();
