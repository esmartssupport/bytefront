// ===== Images.gs =====
/**
 * Agent 6 — Graphic Design Agent (real-photo edition).
 * Policy: every article gets a REAL, license-safe stock photo as its featured image,
 * credited to the photographer. Sources, in order:
 *   1. Pexels API (free key in Script Properties: PEXELS_API_KEY) — Pexels License, hotlinking allowed.
 *   2. Openverse API (no key; CC0 / CC-BY commercial-safe only) — credited with license.
 *   3. Branded category template on jsDelivr (cfg image_base) — last resort only.
 * The theme applies the light "ByteFront treatment" (rounded hero, soft gradient, category chip) in CSS,
 * so photos stay authentic and are never misrepresented as original photography.
 */
function pexelsKey_() { return PropertiesService.getScriptProperties().getProperty('PEXELS_API_KEY') || ''; }

/** Returns {src, alt, credit_name, credit_url, source} or null. */
function findPhoto_(query, altText) {
  query = String(query || '').replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!query) return null;
  var p = pexelsPhoto_(query) || openversePhoto_(query) || commonsPhoto_(query);
  if (!p) {   // generic but still real and relevant fallback, so no article goes out without a photo
    var t = (query + ' ' + (altText || '')).toLowerCase();
    var fb = /secur|passkey|password|phish|privacy|scam|hack|fingerprint|lock/.test(t) ? ['padlock keyboard', 'laptop security'] :
      /phone|mobile|app\b|android|iphone/.test(t) ? ['smartphone hand', 'smartphone desk'] :
      /data|chart|analytic|research|study/.test(t) ? ['laptop charts', 'data center'] : ['laptop desk', 'computer keyboard'];
    for (var i = 0; i < fb.length && !p; i++) p = pexelsPhoto_(fb[i]) || openversePhoto_(fb[i]) || commonsPhoto_(fb[i]);
    if (p) altText = '';   // the photo no longer matches the specific alt text: use the photo's own title
  }
  if (p) p.alt = altText || p.alt || query;
  return p;
}

function pexelsPhoto_(query) {
  var key = pexelsKey_(); if (!key) return null;
  try {
    var r = UrlFetchApp.fetch('https://api.pexels.com/v1/search?per_page=8&orientation=landscape&size=large&query=' + encodeURIComponent(query),
      { headers: { Authorization: key }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { log_('Images', 'WARN', 'Pexels HTTP ' + r.getResponseCode()); return null; }
    var photos = (JSON.parse(r.getContentText()).photos || []).filter(function (ph) { return ph.width >= 1600 && ph.width > ph.height; });
    if (!photos.length) return null;
    var used = usedPhotoIds_();
    var ph = photos.filter(function (x) { return used.indexOf('pexels:' + x.id) < 0; })[0] || photos[0];
    return { id: 'pexels:' + ph.id, src: ph.src.original.split('?')[0] + '?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop',
      alt: ph.alt || query, credit_name: ph.photographer, credit_url: ph.url, source: 'Pexels', license: 'Pexels License' };
  } catch (e) { log_('Images', 'WARN', 'Pexels failed', { error: String(e) }); return null; }
}

function openversePhoto_(query) {
  // Long queries often return nothing on Openverse: retry with the first 3, then 2 words.
  var words = query.split(' '), tries = [query];
  if (words.length > 3) tries.push(words.slice(0, 3).join(' '));
  if (words.length > 2) tries.push(words.slice(0, 2).join(' '));
  var used = usedPhotoIds_();
  for (var t = 0; t < tries.length; t++) {
    try {
      var r = UrlFetchApp.fetch('https://api.openverse.org/v1/images/?page_size=20&license=cc0,by&category=photograph&aspect_ratio=wide&size=large&q=' + encodeURIComponent(tries[t]),
        { muteHttpExceptions: true, headers: { 'User-Agent': 'ByteFrontEngine/1.0 (bytefront.blogspot.com)' } });
      if (r.getResponseCode() === 429) { log_('Images', 'WARN', 'Openverse rate-limited (429), using Wikimedia Commons instead'); return null; }   // do not hammer a rate-limited API
      if (r.getResponseCode() !== 200) { log_('Images', 'WARN', 'Openverse HTTP ' + r.getResponseCode()); continue; }
      var res = (JSON.parse(r.getContentText()).results || []).filter(function (x) {
        return (x.width || 0) >= 1200 && x.width > x.height && x.url && !/\.(svg|gif|tiff?)(\?|$)/i.test(x.url) && used.indexOf('openverse:' + x.id) < 0;
      });
      if (!res.length) continue;
      // prefer stock-photo sources over very large Wikimedia originals
      res.sort(function (a, b) { return (a.source === 'wikimedia') - (b.source === 'wikimedia'); });
      var x = res[0], src = x.url;
      var wm = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^\/]+)$/.exec(src);
      if (wm && x.width > 1600) src = wm[1] + '/thumb/' + wm[2] + '/' + wm[3] + '/1600px-' + wm[3];
      return { id: 'openverse:' + x.id, src: src, alt: x.title || query, credit_name: x.creator || x.source, credit_url: x.foreign_landing_url,
        source: x.source || 'Openverse', license: ((x.license || '').toUpperCase() + ' ' + (x.license_version || '')).trim() };
    } catch (e) { log_('Images', 'WARN', 'Openverse failed', { error: String(e) }); }
  }
  return null;
}

/** Wikimedia Commons (no key): freely licensed modern photos, credited with author + licence. Used when Openverse is rate-limited.
 *  Strict: the file title must contain the searched words, the photo must be a modern camera photo (EXIF date 2005+),
 *  and illustrations, scans, maps, logos and portraits are skipped, so a weak match returns null instead of an odd picture. */
function commonsPhoto_(query) {
  var stop = /^(the|and|with|for|from|into|using|over|under|new|data|google|openai|microsoft|apple|meta|app|apps|ai)$/i;
  var words = String(query).toLowerCase().split(/\s+/).filter(function (w) { return w.length >= 3 && !stop.test(w); });
  if (!words.length) return null;
  var tries = [];
  for (var i = 0; i + 1 < words.length && tries.length < 3; i++) tries.push([words[i], words[i + 1]]);
  if (!tries.length) tries.push([words[0]]);
  var used = usedPhotoIds_();
  var bad = /\b(painting|illustration|drawing|cover|poster|magazine|puck|engraving|lithograph|cartoon|comic|map|logo|diagram|chart|screenshot|icon|flag|portrait|museum|stamp|postcard|scan|book|page|plate|sketch|art|mural|sculpture|statue|coat of arms|svg)\b/i;
  for (var t = 0; t < tries.length; t++) {
    try {
      var q = tries[t].map(function (w) { return 'intitle:' + w; }).join(' ') + ' filetype:bitmap';
      var r = UrlFetchApp.fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiurlwidth=1600&gsrsearch=' + encodeURIComponent(q),
        { muteHttpExceptions: true, headers: { 'User-Agent': 'ByteFrontEngine/2.2 (https://bytefront.blogspot.com)' } });
      if (r.getResponseCode() !== 200) { log_('Images', 'WARN', 'Commons HTTP ' + r.getResponseCode()); continue; }
      var pages = (JSON.parse(r.getContentText()).query || {}).pages || {};
      var list = Object.keys(pages).map(function (k) { return pages[k]; }).sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
      for (var j = 0; j < list.length; j++) {
        var ii = (list[j].imageinfo || [])[0]; if (!ii || ii.mime !== 'image/jpeg' || !ii.thumburl) continue;
        if ((ii.width || 0) < 1400 || ii.width < ii.height * 1.25 || ii.width > ii.height * 2.2) continue;
        var md = ii.extmetadata || {}, lic = String((md.LicenseShortName || {}).value || '');
        if (!/^(CC0|Public domain|CC BY( |-)\d|CC BY-SA( |-)\d)/i.test(lic)) continue;
        var title = String(list[j].title || '').replace(/^File:/, '').replace(/\.[a-z]+$/i, '').replace(/[_-]+/g, ' ');
        if (bad.test(title)) continue;
        var y = /(\d{4})/.exec(String((md.DateTimeOriginal || {}).value || '').replace(/<[^>]+>/g, ''));
        if (!y || Number(y[1]) < 2005) continue;                       // modern camera photos only
        var id = 'commons:' + list[j].pageid; if (used.indexOf(id) > -1) continue;
        var artist = String((md.Artist || {}).value || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Wikimedia Commons contributor';
        return { id: id, src: ii.thumburl, alt: title, credit_name: artist, credit_url: ii.descriptionurl, source: 'Wikimedia Commons', license: lic };
      }
    } catch (e) { log_('Images', 'WARN', 'Commons failed', { error: String(e) }); }
  }
  return null;
}

/** The photo query an article was written with (falls back to the first words of the topic). */
function photoQueryFor_(q) {
  try { var art = JSON.parse(readFile_(q.draft_json_file)); if (art.image_query) return { q: art.image_query, alt: art.image_alt || '' }; } catch (e) {}
  return { q: String(q.topic).replace(/[^A-Za-z ]+/g, ' ').split(/\s+/).slice(0, 3).join(' '), alt: '' };
}

/** Dry run: log which photo would be chosen for each query, without changing any post. */
function testPhotoSearch() {
  ['city intersection traffic light', 'scientist laboratory microscope biology', 'smartphone stock market app', 'laptop desk'].forEach(function (q) {
    var p = commonsPhoto_(q);
    log_('Images', 'INFO', 'test ' + q, p ? { title: p.alt, by: p.credit_name, lic: p.license, url: p.credit_url } : { none: true });
  });
}

/** Replace Wikimedia photos picked by the first (too loose) Commons search on 2026-12-18. */
function replaceCommonsPhotos() {
  var res = [];
  rows_('Published').filter(function (r) { return /^commons:/.test(String(r.photo_id || '')); }).forEach(function (r) {
    try {
      var q = rows_('Queue').filter(function (x) { return String(x.blogger_post_id) === String(r.post_id); })[0] || { topic: r.title };
      var pq = photoQueryFor_(q);
      setCell_('Published', r._row, 'photo_id', 'replaced:' + r.photo_id);
      var post = bloggerApi_('get', '/posts/' + r.post_id);
      var content = String(post.content || '').replace(/^\s*<figure class="bf-featured">[\s\S]*?<\/figure>/, '');
      var p = findPhoto_(pq.q, pq.alt);
      bloggerApi_('patch', '/posts/' + r.post_id, { content: (p ? photoFigure_(p) : '') + content });
      if (p) setCell_('Published', r._row, 'photo_id', p.id);
      res.push(r.title + ' => ' + (p ? p.alt + ' (' + p.source + ')' : 'NO PHOTO (removed)'));
    } catch (e) { res.push(r.title + ' ERROR ' + e); }
  });
  log_('Images', 'INFO', 'replaceCommonsPhotos', res);
  return res;
}

/** Add a real featured photo to engine drafts that were saved without one (e.g. before a photo source was available). */
function fixDraftImages() {
  var n = 0;
  rows_('Queue').filter(function (q) { return q.status === 'draft_in_blogger' && q.blogger_post_id; }).forEach(function (q) {
    try {
      var post = bloggerApi_('get', '/posts/' + q.blogger_post_id, null, 'view=ADMIN');
      if (/^\s*<figure class="bf-featured"><img[^>]+(pexels|openverse|staticflickr|stocksnap|wikimedia|rawpixel)/i.test(post.content || '')) return;
      var art = JSON.parse(readFile_(q.draft_json_file));
      var p = findPhoto_(art.image_query || art.focus_keyword || art.title, art.image_alt || art.title);
      if (!p) { log_('Images', 'WARN', 'Still no photo for draft ' + q.id, { q: art.image_query }); return; }
      var content = String(post.content || '').replace(/^\s*<figure class="bf-featured">[\s\S]*?<\/figure>/, '');
      bloggerApi_('patch', '/posts/' + q.blogger_post_id, { content: photoFigure_(p) + content });
      rows_('Published').forEach(function (r) { if (String(r.post_id) === String(q.blogger_post_id)) setCell_('Published', r._row, 'photo_id', p.id); });
      log_('Images', 'INFO', 'Photo added to draft ' + q.id, { id: p.id, by: p.credit_name, source: p.source }); n++;
    } catch (e) { log_('Images', 'ERROR', 'fixDraftImages failed ' + q.id, { error: String(e) }); }
  });
  return n + ' drafts updated';
}

/** Photo ids already used on published posts (avoid repeats across the site). */
function usedPhotoIds_() {
  try { return rows_('Published').map(function (r) { return r.photo_id || ''; }).filter(String); } catch (e) { return []; }
}

/** HTML for a featured figure with credit. */
function photoFigure_(p) {
  var esc = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var credit = p.credit_name ? ('Photo: <a href="' + esc(p.credit_url) + '" rel="noopener nofollow" target="_blank">' + esc(p.credit_name) + '</a> / ' + esc(p.source) + (p.license && !/pexels/i.test(p.license) ? ' (' + esc(p.license) + ')' : '')) : '';
  return '<figure class="bf-featured"><img alt="' + esc(p.alt) + '" src="' + esc(p.src) + '" width="1600" height="900" />' + (credit ? '<figcaption>' + credit + '</figcaption>' : '') + '</figure>';
}

/** Template fallback (branded category graphic). */
function templateFigure_(art) {
  var base = cfg_('image_base', BF.IMAGE_BASE); if (!base) return '';
  var esc = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  return '<figure class="bf-featured"><img alt="' + esc(art.image_alt || art.title) + '" src="' + base + encodeURIComponent(art.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '.jpg" width="1200" height="675" /></figure>';
}

/** Main entry used by buildHtml_: returns {html, photo_id}. */
function featuredImage_(art) {
  var p = findPhoto_(art.image_query || art.focus_keyword || art.title, art.image_alt || art.title);
  if (p) { log_('Images', 'INFO', 'Photo selected', { id: p.id, by: p.credit_name, q: art.image_query }); return { html: photoFigure_(p), photo_id: p.id }; }
  log_('Images', 'WARN', 'No real photo found, using template', { q: art.image_query });
  return { html: templateFigure_(art), photo_id: '' };
}

/** Add a real photo to live engine/guide posts that were published without one. */
function addMissingPhotos(recentOnly) {
  var n = 0;
  rows_('Queue').filter(function (q) { return q.status === 'published' && q.blogger_post_id && (recentOnly !== true || (q.updated && Date.now() - new Date(q.updated).getTime() < 3 * 86400000)); }).forEach(function (q) {
    if (n >= 3 && recentOnly === true) return;
    try {
      var post = bloggerApi_('get', '/posts/' + q.blogger_post_id);
      if (/<figure class="bf-featured">\s*<img/i.test(post.content || '') || /^\s*<img/i.test(post.content || '')) return;
      var pq = photoQueryFor_(q), p = findPhoto_(pq.q, pq.alt);
      if (!p) { log_('Images', 'WARN', 'No photo for live post ' + q.id); return; }
      bloggerApi_('patch', '/posts/' + q.blogger_post_id, { content: photoFigure_(p) + post.content });
      rows_('Published').forEach(function (r) { if (String(r.post_id) === String(q.blogger_post_id)) setCell_('Published', r._row, 'photo_id', p.id); });
      log_('Images', 'INFO', 'Photo added to live post ' + q.id, { id: p.id, by: p.credit_name, source: p.source }); n++;
    } catch (e) { log_('Images', 'ERROR', 'addMissingPhotos failed ' + q.id, { error: String(e) }); }
  });
  return n + ' posts updated';
}

/** One-off: swap the six launch articles' template graphics for hand-picked, credited Pexels photos. */
var LAUNCH_PHOTOS = {
  'chatgpt vs claude vs gemini': { id: 'pexels:32021560', src: 'https://images.pexels.com/photos/32021560/pexels-photo-32021560.jpeg?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop', alt: 'Smartphone showing an AI chat assistant interface', credit_name: 'Tim Witzdam', credit_url: 'https://www.pexels.com/photo/smartphone-displaying-ai-chat-interface-32021560/', source: 'Pexels' },
  'how to use claude projects': { id: 'pexels:7888655', src: 'https://images.pexels.com/photos/7888655/pexels-photo-7888655.jpeg?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop', alt: 'Person taking notes while working on a laptop at a desk', credit_name: 'RDNE Stock project', credit_url: 'https://www.pexels.com/photo/worker-taking-notes-while-using-a-laptop-7888655/', source: 'Pexels' },
  'what is an ai agent': { id: 'pexels:8566526', src: 'https://images.pexels.com/photos/8566526/pexels-photo-8566526.jpeg?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop', alt: 'Low-angle shot of a humanoid robot with a digital face', credit_name: 'Kindel Media', credit_url: 'https://www.pexels.com/photo/low-angle-shot-of-robot-8566526/', source: 'Pexels' },
  'free ai tools': { id: 'pexels:4977462', src: 'https://images.pexels.com/photos/4977462/pexels-photo-4977462.jpeg?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop', alt: 'Person working on a laptop with a cup of coffee', credit_name: 'kaboompics', credit_url: 'https://www.pexels.com/photo/close-up-of-person-sitting-at-table-working-on-laptop-4977462/', source: 'Pexels' },
  'phishing': { id: 'pexels:30885916', src: 'https://images.pexels.com/photos/30885916/pexels-photo-30885916.jpeg?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop', alt: 'Wooden letter tiles spelling the word phishing', credit_name: 'Markus Winkler', credit_url: 'https://www.pexels.com/photo/phishing-awareness-in-digital-security-30885916/', source: 'Pexels' },
  'google playground': { id: 'pexels:3951449', src: 'https://images.pexels.com/photos/3951449/pexels-photo-3951449.jpeg?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop', alt: 'Person holding a game controller in front of a laptop', credit_name: 'Castorly Stock', credit_url: 'https://www.pexels.com/photo/person-holding-black-game-controller-3951449/', source: 'Pexels' }
};
function replaceLaunchImages() {
  var list = bloggerApi_('get', '/posts', null, 'maxResults=50&fetchBodies=true&status=live') || {};
  var n = 0;
  (list.items || []).forEach(function (post) {
    var key = Object.keys(LAUNCH_PHOTOS).filter(function (k) { return post.title.toLowerCase().indexOf(k) >= 0; })[0];
    if (!key) return;
    var p = LAUNCH_PHOTOS[key];
    var content = post.content;
    // remove the leading template <img> (jsDelivr featured) or an earlier bf-featured figure
    content = content.replace(/^\s*<figure class="bf-featured">[\s\S]*?<\/figure>/, '').replace(/^\s*<img[^>]*brand\/featured[^>]*>/, '');
    var html = photoFigure_(p) + content;
    bloggerApi_('patch', '/posts/' + post.id, { content: html });
    try { var rows = rows_('Published'); rows.forEach(function (r) { if (String(r.post_id) === String(post.id)) setCell_('Published', r._row, 'photo_id', p.id); }); } catch (e) {}
    log_('Images', 'INFO', 'Replaced featured image: ' + post.title, { photo: p.id }); n++;
    Utilities.sleep(1500);
  });
  return n + ' posts updated';
}

function addMissingPhotosRecent() { return addMissingPhotos(true); }

/** One-off 2026-12-18: the Google Finance post got an unsuitable Wikimedia photo; pick a new one for an explicit query. */
function fixFinancePhoto() {
  var res = [];
  rows_('Published').filter(function (r) { return /Google Finance launches/i.test(String(r.title)); }).forEach(function (r) {
    var post = bloggerApi_('get', '/posts/' + r.post_id);
    var content = String(post.content || '').replace(/^\s*<figure class="bf-featured">[\s\S]*?<\/figure>/, '');
    var p = null, qs = ['stock chart smartphone', 'stock market chart', 'financial chart screen', 'smartphone hand'];
    for (var k = 0; k < qs.length && !p; k++) p = pexelsPhoto_(qs[k]) || openversePhoto_(qs[k]) || commonsPhoto_(qs[k]);
    bloggerApi_('patch', '/posts/' + r.post_id, { content: (p ? photoFigure_(Object.assign(p, { alt: 'Stock market chart on a screen' })) : '') + content });
    setCell_('Published', r._row, 'photo_id', p ? p.id : '');
    res.push(r.title + ' => ' + (p ? p.id + ' ' + p.credit_url : 'NO PHOTO (figure removed)'));
  });
  log_('Images', 'INFO', 'fixFinancePhoto', res); Logger.log(res.join('\n')); return res;
}
