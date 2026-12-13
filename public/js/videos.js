/* Videos page (/videos). Everything you'd want to change is in SETTINGS.
   The big player always shows the channel's newest uploads; nothing to update there. */

var SETTINGS = {
  // YouTube channel ID (starts with UC). The player shows this channel's uploads, newest first.
  youtubeChannelId: 'UC7afQFd4v-GgoIjmEuc8nSw',

  // Featured videos under the player. id = the part after watch?v= (or after shorts/).
  // note = one short line shown above the title (optional).
  featured: [
    { id: 'Vh-sQ4H7ygI', title: "We're spelling WHAT? | Let's Allplay: Jibber Jabble", note: 'Collab with Allplay' }
  ],

  // TikToks in the row under "Worth a watch", newest first. id = the number at the end of the video's link
  // (tiktok.com/@tablemcw/video/THIS-NUMBER). Add a new one at the top; drop old ones off the bottom.
  tiktoks: [
    { id: '7674356520724843806', caption: 'One day at Gen Con: the big hall, new releases and Panda Manufacturing' },
    { id: '7673340101585341726', caption: 'RIP summer, Katie' },
    { id: '7664398600457162014', caption: 'Baby McWhirter is coming to a table near you' },
    { id: '7660430338090339614', caption: 'Does this thing still work?' },
    { id: '7630247607851552030', caption: "There aren't enough words" },
    { id: '7629895478146059551', caption: "He's done it again: a masterpiece" }
  ],

  // Where to follow. Set show: true/false to show or hide one.
  socials: [
    { key: 'youtube',   name: 'YouTube',   handle: '@TableMCW', url: 'https://www.youtube.com/@TableMCW',  blurb: 'Playthroughs, design diaries and long-form videos.', action: 'Subscribe', show: true },
    { key: 'tiktok',    name: 'TikTok',    handle: '@tablemcw', url: 'https://www.tiktok.com/@tablemcw',   blurb: 'Quick rules, table moments and prototype peeks.',    action: 'Follow',    show: true },
    { key: 'instagram', name: 'Instagram', handle: '@tablemcw', url: 'https://www.instagram.com/tablemcw', blurb: 'Photos from game nights, components and cons.',      action: 'Follow',    show: false }
  ]
};

(function () {
  function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function ext(a, url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; }
  function frame(src, title) {
    var f = document.createElement('iframe');
    f.src = src; f.title = title; f.loading = 'lazy'; f.allowFullscreen = true;
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    return f;
  }

  // Player: channel uploads playlist (UC… → UU…), else the first featured video.
  var player = document.getElementById('v-player');
  var cid = (SETTINGS.youtubeChannelId || '').trim();
  if (/^UC[\w-]{22}$/.test(cid)) {
    player.appendChild(frame('https://www.youtube-nocookie.com/embed/videoseries?list=UU' + cid.slice(2), 'Latest TableMCW videos'));
  } else if (SETTINGS.featured.length) {
    player.appendChild(frame('https://www.youtube-nocookie.com/embed/' + encodeURIComponent(SETTINGS.featured[0].id), SETTINGS.featured[0].title));
  } else {
    var empty = make('div', 'v-empty');
    empty.appendChild(ext(make('a', 'btn btn-gold', 'Watch on YouTube'), 'https://www.youtube.com/@TableMCW'));
    player.appendChild(empty);
  }

  // Featured
  var grid = document.getElementById('v-featured');
  if (!SETTINGS.featured.length) document.getElementById('featured').hidden = true;
  SETTINGS.featured.forEach(function (v) {
    var a = ext(make('a', 'v-card'), 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id));
    var t = make('span', 'v-thumb');
    var img = document.createElement('img');
    img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/hqdefault.jpg';
    img.alt = ''; img.loading = 'lazy';
    t.appendChild(img);
    t.appendChild(make('span', 'v-play', 'Play'));
    a.appendChild(t);
    if (v.note) a.appendChild(make('span', 'v-note', v.note));
    a.appendChild(make('h3', null, v.title || 'Watch on YouTube'));
    grid.appendChild(a);
  });

  // TikTok row
  var tt = SETTINGS.tiktoks.filter(function (t) { return /^\d{8,25}$/.test(String(t.id)); });
  var row = document.getElementById('v-tiktok');
  if (!tt.length) document.getElementById('tiktok').hidden = true;
  tt.forEach(function (t) {
    var li = make('li', 'v-tt-item');
    var box = make('div', 'v-tt-frame');
    box.appendChild(frame('https://www.tiktok.com/player/v1/' + t.id + '?description=0&music_info=0&rel=0', t.caption || 'TableMCW on TikTok'));
    li.appendChild(box);
    if (t.caption) li.appendChild(make('p', null, t.caption));
    row.appendChild(li);
  });
  [].forEach.call(document.querySelectorAll('.v-tt-btn'), function (b) {
    b.addEventListener('click', function () {
      var step = row.querySelector('.v-tt-item');
      var w = step ? step.getBoundingClientRect().width + 24 : 300;
      row.scrollBy({ left: Number(b.dataset.dir) * w * 2, behavior: 'smooth' });
    });
  });

  // Follow
  var follow = document.getElementById('v-follow');
  SETTINGS.socials.filter(function (s) { return s.show; }).forEach(function (s) {
    var a = ext(make('a', 'v-follow-row'), s.url);
    a.appendChild(make('span', 'v-follow-name', s.name));
    a.appendChild(make('span', 'v-follow-handle', s.handle));
    a.appendChild(make('span', 'v-follow-blurb', s.blurb));
    a.appendChild(make('span', 'v-follow-go', s.action + ' →'));
    var li = make('li'); li.appendChild(a); follow.appendChild(li);
  });
})();
