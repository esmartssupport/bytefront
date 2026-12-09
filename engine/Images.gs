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
  var p = pexelsPhoto_(query) || openversePhoto_(query);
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
  try {
    var r = UrlFetchApp.fetch('https://api.openverse.org/v1/images/?page_size=10&license=cc0,by&aspect_ratio=wide&size=large&q=' + encodeURIComponent(query),
      { muteHttpExceptions: true, headers: { 'User-Agent': 'ByteFrontEngine/1.0 (bytefront.blogspot.com)' } });
    if (r.getResponseCode() !== 200) { log_('Images', 'WARN', 'Openverse HTTP ' + r.getResponseCode()); return null; }
    var res = (JSON.parse(r.getContentText()).results || []).filter(function (x) { return (x.width || 0) >= 1200 && /jpe?g|png|webp/i.test(x.filetype || x.url); });
    if (!res.length) return null;
    var x = res[0];
    return { id: 'openverse:' + x.id, src: x.url, alt: x.title || query, credit_name: x.creator || x.source, credit_url: x.foreign_landing_url,
      source: x.source || 'Openverse', license: (x.license || '').toUpperCase() + ' ' + (x.license_version || '') };
  } catch (e) { log_('Images', 'WARN', 'Openverse failed', { error: String(e) }); return null; }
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
