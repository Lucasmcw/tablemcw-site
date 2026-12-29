/**
 * TableMCW blog: publish Google Docs to the website.
 *
 * Runs in Google Apps Script, in the lucas@tablemcw.com account. Every 10 minutes it looks at
 * Drive > TableMCW Website > Blog > Published and makes the website match:
 *   - a new doc in the folder becomes a post
 *   - an edited doc updates its post
 *   - a doc that leaves the folder (back to Drafts, or the trash) comes off the site
 * It only reads your Drive. It writes to the website's files on GitHub, and Cloudflare republishes the site.
 * It never touches the posts that were moved from Wix. No AI is involved.
 *
 * Setup steps are in README.md > Blog > "Set up Google Docs publishing".
 * Functions to run by hand: setUp, syncNow, rebuildAllPosts, turnOff.
 */

const PUBLISHED_FOLDER_ID = '1HVMMynQuVZTOd391PkeOm1_VkcetXMpD';
const REPO = 'Lucasmcw/tablemcw-site';
const BRANCH = 'main';
const TIME_ZONE = 'America/Chicago';
const MINUTES_BETWEEN_CHECKS = 10;  // 1, 5, 10, 15 or 30
const QUIET_MINUTES = 3;            // waits until you've stopped typing for this long
const RECORD = 'docs/blog-from-google.json'; // which doc made which post
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Run this once. It checks the GitHub key, turns on the timer and publishes anything already waiting. */
function setUp() {
  github_('get', '');
  turnOff();
  ScriptApp.newTrigger('checkFolder').timeBased().everyMinutes(MINUTES_BETWEEN_CHECKS).create();
  sync_({ now: true });
  console.log('All set. The Published folder is checked every ' + MINUTES_BETWEEN_CHECKS + ' minutes.');
}

/** Publishes changes right away instead of waiting for the timer. */
function syncNow() { sync_({ now: true }); }

/** Rewrites every post that came from a Google Doc. Use it after changing docs/post-template.html. */
function rebuildAllPosts() { sync_({ now: true, all: true }); }

/** Stops automatic publishing. Posts that are already up stay up. */
function turnOff() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkFolder') ScriptApp.deleteTrigger(t);
  });
}

/** The timer runs this. */
function checkFolder() { sync_({}); }

function sync_(options) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try { runSync_(options); } finally { lock.releaseLock(); }
}

function runSync_(options) {
  const head = github_('get', '/git/ref/heads/' + BRANCH).object.sha;
  const record = JSON.parse(readFile_(RECORD, head) || '{}');
  const problems = [];
  const inFolder = {};
  const toPublish = [];

  const files = DriveApp.getFolderById(PUBLISHED_FOLDER_ID).getFilesByType(MimeType.GOOGLE_DOCS);
  while (files.hasNext()) {
    const file = files.next();
    if (file.isTrashed()) continue;
    const id = file.getId();
    const edited = file.getLastUpdated().getTime();
    const known = record[id];
    inFolder[id] = true;
    const changed = !known || !known.live || known.edited !== edited;
    if (!changed && !options.all) continue;
    if (!options.now && Date.now() - edited < QUIET_MINUTES * 60000) continue;
    toPublish.push({ id: id, name: file.getName().trim(), edited: edited });
  }
  const toRemove = Object.keys(record).filter(function (id) { return record[id].live && !inFolder[id]; });
  if (!toPublish.length && !toRemove.length) { console.log('Nothing new.'); return; }

  const commit = github_('get', '/git/commits/' + head);
  const listing = github_('get', '/git/trees/' + commit.tree.sha + '?recursive=1');
  if (listing.truncated) throw new Error('GitHub sent an incomplete file list, so nothing was changed.');
  const onSite = {};
  listing.tree.forEach(function (f) { if (f.type === 'blob') onSite[f.path] = true; });
  const template = readFile_('docs/post-template.html', head);
  let list = readFile_('public/blog.html', head);
  if (!template || !list) throw new Error('docs/post-template.html or public/blog.html is missing on GitHub.');

  const changes = [];
  const summary = [];

  toPublish.forEach(function (doc) {
    try {
      if (!doc.name || /^untitled document$/i.test(doc.name)) throw new Error('give the doc a name first; it becomes the title');
      const old = record[doc.id];
      const slug = old ? old.slug : newSlug_(doc.name, onSite, record);
      const post = convertDoc_(doc, slug);
      if (!post.html) throw new Error('the doc is empty');
      const first = old ? old.first : Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd');
      const date = post.date || first;
      const pictures = Object.keys(post.pictures);
      const uploads = pictures.filter(function (p) { return !onSite[p]; }).map(function (p) {
        const blob = github_('post', '/git/blobs', { content: Utilities.base64Encode(post.pictures[p]), encoding: 'base64' });
        return { path: p, mode: '100644', type: 'blob', sha: blob.sha };
      });
      // Nothing below can fail, so a post is either fully updated or left alone.
      uploads.forEach(function (u) { changes.push(u); });
      ((old && old.live && old.pictures) || []).forEach(function (p) {
        if (pictures.indexOf(p) < 0 && onSite[p]) changes.push(deleted_(p));
      });
      changes.push({ path: 'public/post/' + slug + '.html', mode: '100644', type: 'blob', content: buildPage_(template, doc.name, date, post) });
      record[doc.id] = { slug: slug, title: doc.name, first: first, edited: doc.edited, live: true, pictures: pictures };
      list = removeFromList_(list, slug);
      list = addToList_(list, slug, listItem_(slug, doc.name, date, post), date);
      onSite['public/post/' + slug + '.html'] = true;
      summary.push((old && old.live ? 'update ' : 'publish ') + '"' + doc.name + '"');
    } catch (e) {
      problems.push('"' + doc.name + '": ' + e.message);
    }
  });

  toRemove.forEach(function (id) {
    const old = record[id];
    ['public/post/' + old.slug + '.html'].concat(old.pictures || []).forEach(function (p) { if (onSite[p]) changes.push(deleted_(p)); });
    list = removeFromList_(list, old.slug);
    old.live = false; // the address and first date are kept in case it's published again
    old.pictures = [];
    summary.push('remove "' + old.title + '"');
  });

  if (summary.length) {
    changes.push({ path: 'public/blog.html', mode: '100644', type: 'blob', content: list });
    changes.push({ path: RECORD, mode: '100644', type: 'blob', content: JSON.stringify(record, null, 2) + '\n' });
    const tree = github_('post', '/git/trees', { base_tree: commit.tree.sha, tree: changes });
    const made = github_('post', '/git/commits', { message: 'Blog from Google Docs: ' + summary.join(', '), tree: tree.sha, parents: [head] });
    github_('patch', '/git/refs/heads/' + BRANCH, { sha: made.sha, force: false });
    console.log('Done: ' + summary.join(', ') + '. The site updates in a minute or two.');
  }
  // Google emails you when a timed run ends in an error, so this is how you hear about a problem.
  if (problems.length) throw new Error('Some posts were not published. ' + problems.join(' | '));
}

/* ---------- Google Doc to HTML ---------- */

function convertDoc_(doc, slug) {
  const body = DocumentApp.openById(doc.id).getBody();
  const T = DocumentApp.ElementType;
  const post = { html: '', date: '', excerpt: '', thumb: '', pictures: {} };
  const out = [];
  let listItems = [];
  let started = false;
  let canCaption = false;
  let count = 0;
  let firstText = '';

  const endList = function () {
    if (listItems.length) out.push(nestList_(listItems));
    listItems = [];
  };
  const picture = function (image) {
    const blob = image.getBlob();
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' }[blob.getContentType()];
    if (!ext) throw new Error('a picture is an unsupported type (' + blob.getContentType() + '); use JPG or PNG');
    const bytes = blob.getBytes();
    if (bytes.length > 24 * 1024 * 1024) throw new Error('a picture is over 24 MB; make it smaller');
    const hash = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 10);
    const path = 'public/assets/blog/' + slug + '/' + hash + '.' + ext;
    post.pictures[path] = bytes;
    count++;
    const src = path.replace('public', '');
    if (!post.thumb) post.thumb = src;
    const alt = (image.getAltDescription && image.getAltDescription()) || (image.getAltTitle && image.getAltTitle()) || 'Picture ' + count + ' from the post “' + doc.name + '”';
    return { src: src, alt: alt, width: image.getWidth(), height: image.getHeight(), link: safeUrl_(image.getLinkUrl && image.getLinkUrl()) };
  };
  const imgTag = function (p) {
    return '<img src="' + p.src + '" alt="' + esc_(p.alt) + '" width="' + p.width + '" height="' + p.height + '" loading="lazy">';
  };

  for (let i = 0; i < body.getNumChildren(); i++) {
    const el = body.getChild(i);
    const type = el.getType();

    if (type === T.TABLE) {
      endList(); canCaption = false; started = true;
      out.push(tableHtml_(el.asTable()));
      continue;
    }
    if (type !== T.PARAGRAPH && type !== T.LIST_ITEM) continue;

    const par = type === T.LIST_ITEM ? el.asListItem() : el.asParagraph();
    const line = inline_(par);
    const images = line.images.concat(par.getPositionedImages ? par.getPositionedImages() : []);

    // The first line can set the date ("March 3, 2027"). It isn't shown as text.
    if (!started && line.plain && type === T.PARAGRAPH) {
      started = true;
      const d = parseDate_(line.plain);
      if (d) { post.date = d; continue; }
      if (line.plain.toLowerCase() === doc.name.toLowerCase()) { started = false; continue; } // title repeated at the top
    }

    if (type === T.LIST_ITEM) {
      const G = DocumentApp.GlyphType;
      const bullet = [G.BULLET, G.HOLLOW_BULLET, G.SQUARE_BULLET, null].indexOf(par.getGlyphType()) >= 0;
      started = true;
      if (line.html) listItems.push({ level: par.getNestingLevel(), tag: bullet ? 'ul' : 'ol', html: line.html });
    } else if (line.html) {
      endList();
      const H = DocumentApp.ParagraphHeading;
      const h = par.getHeading();
      const video = youtubeId_(line);
      if (video) {
        out.push('<div class="post-video"><iframe src="https://www.youtube-nocookie.com/embed/' + video + '" title="YouTube video" loading="lazy" allowfullscreen></iframe></div>');
      } else if (canCaption && line.allItalic && line.plain.length < 200 && !images.length) {
        out[out.length - 1] = out[out.length - 1].replace('</figure>', function () { return '<figcaption>' + line.html.replace(/<\/?em>/g, '') + '</figcaption></figure>'; });
      } else if (h === H.TITLE || h === H.HEADING1 || h === H.HEADING2) {
        out.push('<h2>' + line.html.replace(/<\/?strong>/g, '') + '</h2>');
      } else if (h === H.HEADING3 || h === H.HEADING4 || h === H.HEADING5 || h === H.HEADING6) {
        out.push('<h3>' + line.html.replace(/<\/?strong>/g, '') + '</h3>');
      } else {
        out.push('<p>' + line.html + '</p>');
        if (!firstText) firstText = line.plain;
        if (!post.excerpt && line.plain.length >= 60) post.excerpt = line.plain;
      }
      canCaption = false;
    }
    if (line.rule) { endList(); out.push('<hr>'); canCaption = false; }

    if (images.length) {
      endList(); started = true;
      const pics = images.map(picture);
      if (pics.length === 1) {
        const p = pics[0];
        const small = p.width < 560 ? ' style="max-width:' + p.width + 'px"' : '';
        const tag = imgTag(p);
        out.push('<figure' + small + '>' + (p.link ? '<a ' + linkAttrs_(p.link) + '>' + tag + '</a>' : tag) + '</figure>');
        canCaption = true;
      } else {
        out.push('<div class="post-gallery">\n' + pics.map(function (p) {
          return '<a href="' + p.src + '" target="_blank" rel="noopener">' + imgTag(p) + '</a>';
        }).join('\n') + '\n</div>');
        canCaption = false;
      }
    }
  }
  endList();
  post.html = out.join('\n');
  post.excerpt = shorten_(post.excerpt || firstText);
  return post;
}

/** One paragraph's text as HTML, plus any pictures sitting in it. */
function inline_(par) {
  const T = DocumentApp.ElementType;
  const r = { html: '', plain: '', images: [], allItalic: true, rule: false, links: [] };
  for (let i = 0; i < par.getNumChildren(); i++) {
    const el = par.getChild(i);
    const type = el.getType();
    if (type === T.TEXT) {
      const text = el.asText();
      const s = text.getText();
      const starts = text.getTextAttributeIndices();
      if (starts[0] !== 0) starts.unshift(0);
      starts.forEach(function (from, k) {
        const part = s.slice(from, k + 1 < starts.length ? starts[k + 1] : s.length);
        if (!part) return;
        r.plain += part;
        const core = part.replace(/^ +| +$/g, '');
        if (!core) { r.html += part; return; }
        let h = esc_(core).replace(/[\r\n\v]+/g, '<br>');
        if (text.isStrikethrough(from)) h = '<s>' + h + '</s>';
        if (text.isItalic(from)) h = '<em>' + h + '</em>'; else r.allItalic = false;
        if (text.isBold(from)) h = '<strong>' + h + '</strong>';
        const url = safeUrl_(text.getLinkUrl(from));
        if (url) { h = '<a ' + linkAttrs_(url) + '>' + h + '</a>'; r.links.push(url); }
        r.html += part.match(/^ */)[0] + h + part.match(/ *$/)[0];
      });
    } else if (type === T.INLINE_IMAGE) {
      r.images.push(el.asInlineImage());
    } else if (type === T.HORIZONTAL_RULE) {
      r.rule = true;
    } else if (type === T.RICH_LINK) {
      const chip = el.asRichLink();
      const url = safeUrl_(chip.getUrl());
      const label = chip.getTitle() || url;
      if (url) { r.html += '<a ' + linkAttrs_(url) + '>' + esc_(label) + '</a>'; r.links.push(url); } else r.html += esc_(label);
      r.plain += label; r.chip = true; r.allItalic = false;
    } else if (type === T.DATE) {
      const d = el.asDate().getDisplayText();
      r.html += esc_(d); r.plain += d; r.allItalic = false;
    } else if (type === T.PERSON) {
      const name = el.asPerson().getName() || '';
      r.html += esc_(name); r.plain += name; r.allItalic = false;
    }
  }
  r.html = r.html.replace(/^(?:\s|<br>)+|(?:\s|<br>)+$/g, '');
  r.plain = r.plain.replace(/\s+/g, ' ').trim();
  return r;
}

function nestList_(items) {
  // Turns [{level, tag, html}] into nested lists.
  let html = '';
  const open = [];
  items.forEach(function (it) {
    while (open.length && (open[open.length - 1].level > it.level)) html += '</li>\n</' + open.pop().tag + '>\n';
    const top = open[open.length - 1];
    if (top && top.level === it.level && top.tag === it.tag) html += '</li>\n';
    else {
      if (top && top.level === it.level) html += '</li>\n</' + open.pop().tag + '>\n';
      html += '<' + it.tag + '>\n';
      open.push(it);
    }
    html += '<li>' + it.html;
  });
  while (open.length) html += '</li>\n</' + open.pop().tag + '>' + (open.length ? '\n' : '');
  return html;
}

function tableHtml_(table) {
  const rows = [];
  for (let r = 0; r < table.getNumRows(); r++) {
    const row = table.getRow(r);
    let cells = '';
    for (let c = 0; c < row.getNumCells(); c++) {
      const cell = row.getCell(c);
      const parts = [];
      for (let i = 0; i < cell.getNumChildren(); i++) {
        const el = cell.getChild(i);
        const type = el.getType();
        const par = type === DocumentApp.ElementType.PARAGRAPH ? el.asParagraph() : type === DocumentApp.ElementType.LIST_ITEM ? el.asListItem() : null;
        if (!par) continue;
        const line = inline_(par);
        if (line.images.length) throw new Error('a picture is inside a table; move it out of the table');
        if (line.html) parts.push(line.html);
      }
      cells += '<td>' + parts.join('<br>') + '</td>';
    }
    rows.push('<tr>' + cells + '</tr>');
  }
  return '<div class="post-table"><table>\n' + rows.join('\n') + '\n</table></div>';
}

/* ---------- Pages and the blog list ---------- */

function buildPage_(template, title, date, post) {
  const description = post.excerpt || title + ', posted ' + longDate_(date) + '.';
  const article = '<article class="wrap post">\n<header class="post-head">\n<p class="post-date"><time datetime="' + date + '">' + longDate_(date) + '</time></p>\n<h1>' + esc_(title) + '</h1>\n</header>\n<div class="post-body">\n' + post.html + '\n</div>\n</article>';
  return template
    .replace(/<title>[\s\S]*?<\/title>/, function () { return '<title>' + esc_(title) + ' — TableMCW</title>'; })
    .replace(/(<meta name="description" content=")[^"]*"/, function (m, start) { return start + esc_(description) + '"'; })
    .replace(/<article[\s\S]*<\/article>/, function () { return article; });
}

function listItem_(slug, title, date, post) {
  return '<li><a href="/post/' + slug + '"><time datetime="' + date + '">' + longDate_(date) + '</time><span class="blog-text"><b>' + esc_(title) + '</b>' +
    (post.excerpt ? '<span>' + esc_(post.excerpt) + '</span>' : '') + '</span><span class="blog-thumb">' +
    (post.thumb ? '<img src="' + post.thumb + '" alt="" loading="lazy">' : '') + '</span></a></li>';
}

function removeFromList_(page, slug) {
  page = page.split('\n').filter(function (l) { return l.indexOf('<li><a href="/post/' + slug + '">') !== 0; }).join('\n');
  // Drop a year that has no posts left.
  return page.replace(/<section class="blog-year"[^>]*>\n<h2[^>]*>\d{4}<\/h2>\n<ol class="blog-list">\n<\/ol>\n<\/section>\n/g, '').replace(/\n{3,}/g, '\n\n').replace('</section>\n\n</div>', '</section>\n</div>');
}

function addToList_(page, slug, item, date) {
  const year = date.slice(0, 4);
  const lines = page.split('\n');
  let at = lines.findIndex(function (l) { return l.indexOf('<h2 id="y' + year + '">') === 0; });
  if (at < 0) {
    // First post of its year: goes above the next older year, or after the oldest one.
    const section = ['<section class="blog-year" aria-labelledby="y' + year + '">', '<h2 id="y' + year + '">' + year + '</h2>', '<ol class="blog-list">', item, '</ol>', '</section>', ''];
    let spot = lines.findIndex(function (l) { const m = l.match(/^<section class="blog-year" aria-labelledby="y(\d{4})">/); return m && m[1] < year; });
    if (spot < 0) { spot = lines.lastIndexOf('</section>', lines.findIndex(function (l) { return l.indexOf('<section class="signup"') === 0; })) + 1; section.unshift(''); section.pop(); }
    if (spot < 1) throw new Error('could not find the list of years in public/blog.html');
    lines.splice.apply(lines, [spot, 0].concat(section));
    return lines.join('\n');
  }
  at += 2; // skip the year heading and <ol>
  while (lines[at].indexOf('<li>') === 0) {
    const m = lines[at].match(/<time datetime="([^"]+)"/);
    if (m && m[1] <= date) break;
    at++;
  }
  lines.splice(at, 0, item);
  return lines.join('\n');
}

/* ---------- Small helpers ---------- */

function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function safeUrl_(url) { return url && /^(https?:\/\/|mailto:)/i.test(url) ? url : ''; }

function linkAttrs_(url) {
  const own = url.match(/^https?:\/\/(?:www\.)?tablemcw\.com(\/.*)?$/i);
  return own ? 'href="' + esc_(own[1] || '/') + '"' : 'href="' + esc_(url) + '"' + (/^mailto:/i.test(url) ? '' : ' target="_blank" rel="noopener"');
}

/** A YouTube link alone on its line becomes a player. */
function youtubeId_(line) {
  if (line.images.length) return '';
  const link = line.chip && line.links.length === 1 && line.html.indexOf('<a ') === 0 && /<\/a>$/.test(line.html) ? line.links[0] : line.plain;
  const m = link.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#]\S*)?$/);
  return m ? m[1] : '';
}

function parseDate_(s) {
  s = s.replace(/^date:\s*/i, '').replace(/^(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?,?\s+/i, '');
  let y, m, d, x;
  if ((x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = x[1]; m = +x[2]; d = +x[3]; }
  else if ((x = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { m = +x[1]; d = +x[2]; y = x[3]; }
  else if ((x = s.match(/^([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/i))) {
    const name = x[1].toLowerCase().replace(/^sept$/, 'sep');
    m = MONTHS.findIndex(function (n) { return n.toLowerCase().indexOf(name) === 0; }) + 1; d = +x[2]; y = x[3];
  }
  if (!m || m > 12 || !d || d > new Date(+y, m, 0).getDate()) return '';
  return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
}

function longDate_(iso) { const p = iso.split('-'); return MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }

function shorten_(s) { return s.length <= 170 ? s : s.slice(0, 170).replace(/\s+\S*$/, '').replace(/[\s,;:.\-–—]+$/, '') + '…'; }

function newSlug_(title, onSite, record) {
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '') || 'post';
  const taken = Object.keys(record).map(function (id) { return record[id].slug; });
  let slug = base;
  for (let n = 2; onSite['public/post/' + slug + '.html'] || taken.indexOf(slug) >= 0; n++) slug = base + '-' + n;
  return slug;
}

function deleted_(path) { return { path: path, mode: '100644', type: 'blob', sha: null }; }

/* ---------- GitHub ---------- */

function readFile_(path, ref) {
  const res = request_('get', '/contents/' + path + '?ref=' + ref, null, 'application/vnd.github.raw+json');
  if (res.getResponseCode() === 404) return '';
  return check_(res).getContentText('UTF-8');
}

function github_(method, path, body) { return JSON.parse(check_(request_(method, path, body)).getContentText('UTF-8')); }

function request_(method, path, body, accept) {
  const key = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!key) throw new Error('The GitHub key is missing. Add it under Project Settings > Script Properties as GITHUB_TOKEN.');
  const options = {
    method: method,
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + key.trim(), Accept: accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
  };
  if (body) { options.contentType = 'application/json'; options.payload = JSON.stringify(body); }
  return UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + path, options);
}

function check_(res) {
  const code = res.getResponseCode();
  if (code < 300) return res;
  if (code === 401) throw new Error('GitHub did not accept the key. It may have expired: make a new one and replace GITHUB_TOKEN in Script Properties.');
  if (code === 403 || code === 404) throw new Error('GitHub refused (' + code + '). Check that the key covers ' + REPO + ' with Contents set to "Read and write".');
  throw new Error('GitHub answered ' + code + ': ' + res.getContentText().slice(0, 200));
}
