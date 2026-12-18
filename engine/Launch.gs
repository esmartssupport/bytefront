
// ===== Launch.gs =====
/** One-off: publish the six source-verified launch articles from the repo via the Blogger API (with hosted featured images). */
var LAUNCH_SLUGS = ['chatgpt-vs-claude-vs-gemini-plans-pricing','how-to-use-claude-projects','what-is-an-ai-agent-plain-english','free-ai-tools-no-credit-card','how-to-spot-ai-generated-phishing-emails','google-playground-ai-game-builder-explained'];
var RAW = 'https://raw.githubusercontent.com/esmartssupport/bytefront/main/';
var IMG = 'https://cdn.jsdelivr.net/gh/esmartssupport/bytefront@main/brand/featured/';
function importLaunchArticles() {
  var done = 0;
  LAUNCH_SLUGS.forEach(function (slug) {
    var r = UrlFetchApp.fetch(RAW + 'src/articles/' + slug + '.json', { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { log_('Launch', 'ERROR', 'Missing article JSON: ' + slug); return; }
    var a = JSON.parse(r.getContentText());
    if (titleExists_(a.title)) { log_('Launch', 'INFO', 'Already exists: ' + a.title); return; }
    var html = '<img alt="' + a.title.replace(/"/g, '&quot;') + '" src="' + IMG + slug + '.jpg" width="1200" height="675" />' + a.html;
    var post = bloggerApi_('post', '/posts', { kind: 'blogger#post', title: a.title, content: html, labels: a.labels }, 'isDraft=false');
    appendObj_('Published', { post_id: post.id, url: post.url, title: a.title, labels: a.labels.join(', '), published: post.published, last_updated: post.updated, focus_keyword: '', word_count: a.html.replace(/<[^>]+>/g, ' ').split(/\s+/).length, status: 'live' });
    log_('Launch', 'INFO', 'Published: ' + a.title, { url: post.url }); done++;
  });
  return done + ' published';
}

/**
 * Publish editor-written guides from the repo: src/articles/manifest.json lists slugs, each src/articles/<slug>.json has
 * {title, labels, category, description, html, image_query, image_alt}. Already-published titles are skipped, so it is safe to re-run.
 * New guides only need two uploads to GitHub (the JSON and the manifest) and one run of this function.
 */
function publishRepoArticles() {
  var base = 'https://raw.githubusercontent.com/esmartssupport/bytefront/refs/heads/main/src/articles/';
  var get = function (name) { return UrlFetchApp.fetch(base + name + '?nc=' + Date.now(), { muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache' } }); };
  var m = get('manifest.json');
  if (m.getResponseCode() !== 200) { log_('Launch', 'ERROR', 'manifest.json not found', { status: m.getResponseCode() }); return 'no manifest'; }
  var done = 0, skipped = 0;
  JSON.parse(m.getContentText()).slugs.forEach(function (slug) {
    try {
      var r = get(slug + '.json');
      if (r.getResponseCode() !== 200) { log_('Launch', 'ERROR', 'Missing article JSON: ' + slug); return; }
      var a = JSON.parse(r.getContentText());
      if (titleExists_(a.title)) { skipped++; return; }
      var pb = POLICY_BLOCK.exec(a.title + ' ' + String(a.html).replace(/<[^>]+>/g, ' '));
      if (pb) { log_('Launch', 'WARN', 'Guide blocked by policy list: ' + slug, { term: pb[0] }); return; }
      var p = findPhoto_(a.image_query || a.title, a.image_alt || a.title);
      var html = (p ? photoFigure_(p) : '') + a.html;
      var post = bloggerApi_('post', '/posts', { kind: 'blogger#post', title: a.title, content: html, labels: a.labels }, 'isDraft=false');
      appendObj_('Published', { post_id: post.id, url: post.url, title: a.title, labels: a.labels.join(', '), published: post.published, last_updated: post.updated, focus_keyword: '', word_count: a.html.replace(/<[^>]+>/g, ' ').split(/\s+/).length, status: 'live', photo_id: p ? p.id : '' });
      appendObj_('Queue', { id: 'G' + Utilities.formatDate(new Date(), 'UTC', 'yyMMddHHmm') + '-' + (done + 1), status: 'published', created: new Date(), category: a.category || a.labels[0], topic: a.title, focus_keyword: '', angle: 'Editor-written evergreen guide', source_urls: '', source_name: 'editorial', tier: 0, score: 0, notes: 'guide from repo: ' + slug, blogger_post_id: post.id, post_url: post.url, updated: new Date() });
      log_('Launch', 'INFO', 'Guide published: ' + a.title, { url: post.url, photo: p ? p.id : 'none' }); done++;
      Utilities.sleep(2000);
    } catch (e) { log_('Launch', 'ERROR', 'Guide failed: ' + slug, { error: String(e) }); }
  });
  return done + ' published, ' + skipped + ' already live';
}


/**
 * Free Online Tools: create or update Blogger PAGES from src/tools/<slug>.json in the repo ({slug, url_title, title, html}).
 * A new page is created with the short url_title so Blogger gives it the clean address /p/<slug>.html, then renamed to the SEO title.
 * Existing pages (matched by address) are updated in place, so the address never changes. Posts and the news pipeline are not touched.
 */
function publishRepoTools() {
  var base = 'https://raw.githubusercontent.com/esmartssupport/bytefront/refs/heads/main/src/tools/';
  var get = function (name) { return UrlFetchApp.fetch(base + name + '?nc=' + Date.now(), { muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache' } }); };
  var m = get('manifest.json');
  if (m.getResponseCode() !== 200) { log_('Tools', 'ERROR', 'tools manifest.json not found', { status: m.getResponseCode() }); return 'no manifest'; }
  var pages = (bloggerApi_('get', '/pages', null, 'fetchBodies=false&maxResults=100').items) || [];
  var res = [];
  JSON.parse(m.getContentText()).slugs.forEach(function (slug) {
    try {
      var r = get(slug + '.json');
      if (r.getResponseCode() !== 200) { res.push(slug + ' MISSING in repo'); return; }
      var t = JSON.parse(r.getContentText()), re = new RegExp('/p/' + slug + '\\.html$');
      if (POLICY_BLOCK.test(t.title)) { res.push(slug + ' blocked by policy check'); return; }
      var ex = pages.filter(function (p) { return re.test(p.url || ''); })[0];
      if (ex) { bloggerApi_('patch', '/pages/' + ex.id, { title: t.title, content: t.html }); res.push(slug + ' updated ' + ex.url); return; }
      var np; try { np = bloggerApi_('post', '/pages', { title: t.url_title, content: t.html }); } catch (e1) { if (!/429/.test(String(e1))) throw e1; Utilities.sleep(45000); np = bloggerApi_('post', '/pages', { title: t.url_title, content: t.html }); }
      Utilities.sleep(4000);
      bloggerApi_('patch', '/pages/' + np.id, { title: t.title });
      res.push(slug + (re.test(np.url || '') ? ' created ' : ' created with UNEXPECTED address ') + np.url);
    } catch (e) { res.push(slug + ' ERROR ' + e); }
  });
  log_('Tools', 'INFO', 'publishRepoTools', res);
  Logger.log(res.join('\n'));
  return res;
}


/** Add one contextual "free tool" line to existing articles where a ByteFront tool is directly relevant. Idempotent (skips posts that already have it). */
function linkToolsInArticles() {
  var MAP = [
    [/better ai prompts|prompt/i, 'ai-prompt-builder', 'AI Prompt Builder', 'turn a role, task and context into a structured prompt for ChatGPT, Claude or Gemini'],
    [/hallucination/i, 'ai-prompt-builder', 'AI Prompt Builder', 'build prompts that tell the model to say when it is unsure instead of guessing'],
    [/passkey|password|phishing/i, 'password-generator', 'Secure Password Generator', 'create a strong random password in your browser for accounts that do not support passkeys yet'],
    [/chatgpt vs claude|plans, prices|api pric|energy and water|token/i, 'ai-api-cost-calculator', 'AI API Cost Calculator', 'estimate what an OpenAI, Claude or Gemini integration costs per month'],
    [/ai agent/i, 'ai-token-counter', 'AI Token Counter', 'check how much of a context window a prompt uses before you send it'],
    [/free ai tools|best free/i, 'free-online-tools', 'Free Online Tools', 'browser-based image, PDF, QR, text and AI utilities with no sign-up']
  ];
  var res = [], posts = [], token = '';
  do { var page = bloggerApi_('get', '/posts', null, 'status=live&maxResults=50&fetchBodies=true' + (token ? '&pageToken=' + token : '')); posts = posts.concat(page.items || []); token = page.nextPageToken || ''; } while (token);
  posts.forEach(function (p) {
    try {
      var c = String(p.content || ''); if (c.indexOf('bf-toolcta') > -1) return;
      var m = MAP.filter(function (x) { return x[0].test(p.title); })[0]; if (!m) return;
      var box = '<p class="bf-toolcta" style="border:1px solid #dbe3f0;border-left:4px solid #2563EB;border-radius:10px;padding:12px 16px;background:rgba(37,99,235,.05);font-family:Inter,system-ui,sans-serif;font-size:16px"><strong>Free tool:</strong> <a href="https://bytefront.blogspot.com/p/' + m[1] + '.html">ByteFront ' + m[2] + '</a> lets you ' + m[3] + '.</p>';
      var i = c.indexOf('<h2'); if (i < 0) return;
      var j = c.indexOf('<h2', i + 3); var at = j > -1 ? j : i;          // before the second section, so it sits inside the article body
      bloggerApi_('patch', '/posts/' + p.id, { content: c.slice(0, at) + box + c.slice(at) });
      res.push(p.title + ' -> ' + m[1]);
    } catch (e) { res.push(p.title + ' ERROR ' + e); }
  });
  log_('SEO', 'INFO', 'linkToolsInArticles', res); Logger.log(res.join('\n')); return res;
}
