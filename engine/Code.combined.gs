/** ByteFront Engine v2.6 — generated 2026-12-18. Source files: engine/*.gs in the project repo. */
var SPREADSHEET_ID = '1RFapKTdQfPA-xtsX7uXLjE-MfPMGfD-75K9zl39_AyQ';
/** Run once from the editor to grant every permission the engine needs (shows Google's consent screen for any that are missing). */
function authorizeAll() { ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL); return 'all scopes granted'; }
function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }

// ===== Config.gs =====
/**
 * ByteFront Engine — Config
 * Master Website Manager + 12 agent stages, running as a Google Apps Script bound to the
 * "ByteFront Control Center" Google Sheet. Everything here is free-tier and runs in the blog
 * owner's Google account; no tokens are stored anywhere except Script Properties (Gemini key).
 */
var BF = {
  BLOG_ID: '5060384989911128106',
  BLOG_URL: 'https://bytefront.blogspot.com',
  SITE_NAME: 'ByteFront',
  PUBLISHER: 'eSmarts Solution',
  AUTHOR: 'ByteFront Editorial',
  GEMINI_MODEL: 'gemini-3.5-flash-lite',          // override in Config sheet if needed
  GEMINI_ENDPOINT: 'https://generativelanguage.googleapis.com/v1beta/models/',
  IMAGE_BASE: '',                             // e.g. https://cdn.jsdelivr.net/gh/esmartssolution07/bytefront@main/brand/featured/
  CATEGORIES: ['AI News','AI Tools','Free AI Tools','Tutorials','Comparisons','Reviews','Productivity','Emerging Tech','Cybersecurity','AI Automation','ChatGPT','Claude AI','Google Gemini','Apps & Software','Future Tech','Artificial Intelligence','Guides'],
  // Suggested content mix (percent) — adjust in Config sheet after real data arrives
  MIX: { 'Tutorials': 30, 'Guides': 25, 'AI News': 20, 'Comparisons': 15, 'Productivity': 10 },
  SENSITIVE: /\b(lawsuit|sued|court|election|politic|war|military|weapon|death|died|killed|suicide|abuse|harass|crypto(currency)? price|stock price|invest(ment)? advice|medical|diagnos|drug|casino|gambling|adult)\b/i
};

// Primary + reputable sources. Official blogs first (tier 1), publications second (tier 2).
var SOURCES = [
  { name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', tier: 1 },
  { name: 'Anthropic News', url: 'https://www.anthropic.com/rss.xml', tier: 1 },
  { name: 'Google Blog (AI)', url: 'https://blog.google/technology/ai/rss/', tier: 1 },
  { name: 'Google Keyword', url: 'https://blog.google/rss/', tier: 1 },
  { name: 'Microsoft AI Blog', url: 'https://blogs.microsoft.com/ai/feed/', tier: 1 },
  { name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', tier: 1 },
  { name: 'GitHub Blog', url: 'https://github.blog/feed/', tier: 1 },
  { name: 'The Verge AI', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', tier: 2 },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', tier: 2 },
  { name: 'Ars Technica AI', url: 'https://arstechnica.com/ai/feed/', tier: 2 },
  { name: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/', tier: 2 },
  { name: 'Google News: AI tools', url: 'https://news.google.com/rss/search?q=%22AI+tool%22+OR+%22AI+tools%22+when:2d&hl=en-US&gl=US&ceid=US:en', tier: 3 },
  { name: 'Google News: ChatGPT Claude Gemini', url: 'https://news.google.com/rss/search?q=ChatGPT+OR+Claude+OR+Gemini+when:2d&hl=en-US&gl=US&ceid=US:en', tier: 3 }
];

// Evergreen seed queries for keyword discovery (long-tail via Google Suggest, no fabricated volumes)
var SEEDS = ['how to use chatgpt', 'how to use claude ai', 'how to use gemini', 'best free ai tools', 'ai tools for', 'chatgpt vs', 'claude vs', 'ai automation for', 'how to automate', 'ai for students', 'ai for small business', 'notebooklm', 'ai agent', 'prompt engineering', 'ai image generator free', 'ai writing tool', 'ai note taking', 'ai email assistant', 'ai spreadsheet', 'ai cybersecurity'];

function cfg_(key, fallback) {
  var sh = ss_().getSheetByName('Config');
  if (!sh) return fallback;
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (String(data[i][0]).trim() === key) {
    var v = data[i][1];
    if (v === '' || v === null) return fallback;
    if (typeof fallback === 'boolean') return String(v).toLowerCase() === 'true';
    if (typeof fallback === 'number') return Number(v);
    return v;
  }
  return fallback;
}

var CONFIG_DEFAULTS = [
  ['key', 'value', 'description'],
  ['paused', 'false', 'Set true to pause all automation (research, writing, publishing). Monitoring continues.'],
  ['emergency_stop', 'false', 'Set true to stop EVERYTHING including monitoring until reset.'],
  ['auto_publish', 'false', 'false = draft-first (all articles saved as Blogger drafts for your approval). true = publish verified low-risk articles automatically.'],
  ['max_articles_per_day', '2', 'Daily cap on new drafts/publications (1-3 recommended).'],
  ['max_gemini_calls_per_day', '60', 'Safety cap under the free-tier quota.'],
  ['gemini_model', 'gemini-3.5-flash-lite', 'Model used for drafting and fact-checking.'],
  ['research_items_per_run', '8', 'How many topic candidates to add to the queue per research run.'],
  ['min_words', '700', 'Minimum article length accepted by QA.'],
  ['image_base', '', 'Base URL for category featured images (jsDelivr/GitHub). Leave blank to publish without image.'],
  ['report_email', '', 'Optional: email address for daily/weekly reports.'],
  ['gsc_site', 'https://bytefront.blogspot.com/', 'Search Console property URL (after verification).']
];

// ===== Sheets.gs =====
/** ByteFront Engine — Sheet storage, logging and persistent task records */
var SHEETS = {
  Config: ['key', 'value', 'description'],
  Queue: ['id', 'status', 'created', 'category', 'topic', 'focus_keyword', 'angle', 'source_urls', 'source_name', 'tier', 'score', 'notes', 'draft_json_file', 'blogger_post_id', 'post_url', 'updated'],
  Published: ['post_id', 'url', 'title', 'labels', 'published', 'last_updated', 'focus_keyword', 'word_count', 'status', 'last_checked', 'issues', 'photo_id'],
  Keywords: ['keyword', 'seed', 'first_seen', 'used_in_post', 'notes'],
  Seen: ['fingerprint', 'title', 'first_seen'],
  Log: ['time', 'agent', 'level', 'message', 'details'],
  Dashboard: ['metric', 'value', 'updated'],
  Reports: ['date', 'type', 'report'],
  Approvals: ['queue_id', 'title', 'reason', 'post_url', 'decision (approve/reject)', 'decided'],
  Indexing: ['url', 'verdict', 'coverage', 'last_crawl', 'checked'],
  Alerts: ['time', 'issues', 'details']
};

function sheet_(name) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(SHEETS[name] || ['data']);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, (SHEETS[name] || ['data']).length).setFontWeight('bold');
  }
  return sh;
}

function ensureSheets() {
  Object.keys(SHEETS).forEach(function (n) { sheet_(n); });
  var cfg = sheet_('Config');
  if (cfg.getLastRow() < 2) cfg.getRange(1, 1, CONFIG_DEFAULTS.length, 3).setValues(CONFIG_DEFAULTS);
  var def = ss_().getSheetByName('Sheet1');
  if (def && ss_().getSheets().length > 1) ss_().deleteSheet(def);
}

function log_(agent, level, message, details) {
  bumpCount_(agent, String(message).split(' ')[0]);
  try {
    sheet_('Log').appendRow([new Date(), agent, level, String(message).slice(0, 500), details ? JSON.stringify(details).slice(0, 2000) : '']);
  } catch (e) { console.log(agent + ' ' + level + ' ' + message); }
  console.log('[' + agent + '] ' + level + ': ' + message);
}

function rows_(name) {
  var sh = sheet_(name), last = sh.getLastRow();
  if (last < 2) return [];
  var head = SHEETS[name];
  return sh.getRange(2, 1, last - 1, head.length).getValues().map(function (r, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function setCell_(name, row, col, value) {
  var idx = SHEETS[name].indexOf(col) + 1;
  if (idx > 0) sheet_(name).getRange(row, idx).setValue(value);
}

function appendObj_(name, obj) {
  sheet_(name).appendRow(SHEETS[name].map(function (h) { return obj[h] === undefined ? '' : obj[h]; }));
}

function dash_(metric, value) {
  var sh = sheet_('Dashboard'), data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (data[i][0] === metric) { sh.getRange(i + 1, 2, 1, 2).setValues([[value, new Date()]]); return; }
  sh.appendRow([metric, value, new Date()]);
}

function fingerprint_(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(the|a|an|of|to|for|and|in|on|with|how|what|is|vs|your)\b/g, '').replace(/\s+/g, ' ').trim().split(' ').sort().slice(0, 8).join(' ');
}

function isSeen_(title) {
  var fp = fingerprint_(title);
  return rows_('Seen').some(function (r) { return r.fingerprint === fp; }) ||
    rows_('Published').some(function (r) { return fingerprint_(r.title) === fp; }) ||
    rows_('Queue').some(function (r) { return fingerprint_(r.topic) === fp; });
}

function markSeen_(title) { appendObj_('Seen', { fingerprint: fingerprint_(title), title: title, first_seen: new Date() }); }

function today_() { return Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd'); }

/** Daily counters live in Script Properties (key cnt:<agent>:<first word>:<yyyy-MM-dd>) so caps never depend on how the Log sheet stores dates. */
function bumpCount_(agent, word) {
  if (!/^(Writer:drafted|Publisher:posted|Gemini:call)$/.test(agent + ':' + word)) return;
  try {
    var p = PropertiesService.getScriptProperties(), k = 'cnt:' + agent + ':' + word + ':' + today_();
    var cur = Number(p.getProperty(k) || 0);
    if (!cur) p.getKeys().forEach(function (x) { if (/^cnt:/.test(x) && x.slice(-10) !== today_()) p.deleteProperty(x); });
    p.setProperty(k, String(cur + 1));
  } catch (e) {}
}
function countToday_(agent, needle) {
  return Number(PropertiesService.getScriptProperties().getProperty('cnt:' + agent + ':' + needle + ':' + today_()) || 0);
}

/** Draft/backup storage inside the Control Center spreadsheet (sheet "Files", chunked rows) — no Drive scope needed. */
function filesSheet_() {
  var ss = ss_(), sh = ss.getSheetByName('Files');
  if (!sh) { sh = ss.insertSheet('Files'); sh.appendRow(['name', 'part', 'chunk', 'saved']); sh.setFrozenRows(1); }
  return sh;
}
function saveFile_(name, content) {
  var sh = filesSheet_(), last = sh.getLastRow();
  if (last > 1) {
    var names = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = names.length - 1; i >= 0; i--) if (names[i][0] === name) sh.deleteRow(i + 2);
  }
  var rows = [], size = 40000, now = new Date();
  for (var p = 0, k = 0; p < content.length; p += size, k++) rows.push([name, k, content.substr(p, size), now]);
  if (!rows.length) rows.push([name, 0, '', now]);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
  return name;
}
function readFile_(name) {
  var sh = filesSheet_(), last = sh.getLastRow();
  if (last < 2) throw new Error('Stored file not found: ' + name);
  var parts = sh.getRange(2, 1, last - 1, 3).getValues().filter(function (r) { return r[0] === name; });
  if (!parts.length) throw new Error('Stored file not found: ' + name);
  parts.sort(function (a, b) { return a[1] - b[1]; });
  return parts.map(function (r) { return r[2]; }).join('');
}

// ===== Research.gs =====
/** Agent 2 — International Trend Research + Agent 3 — Keyword Research & Content Strategy */

function fetchFeed_(src) {
  try {
    var res = UrlFetchApp.fetch(src.url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (ByteFrontBot; +https://bytefront.blogspot.com)' } });
    if (res.getResponseCode() !== 200) return [];
    var doc = XmlService.parse(res.getContentText());
    var root = doc.getRootElement(), items = [];
    var atom = XmlService.getNamespace('http://www.w3.org/2005/Atom');
    if (root.getName() === 'feed') {
      root.getChildren('entry', atom).forEach(function (e) {
        var link = e.getChildren('link', atom).map(function (l) { return l.getAttribute('href') ? l.getAttribute('href').getValue() : ''; }).filter(String)[0] || '';
        items.push({ title: txt_(e.getChild('title', atom)), link: link, date: txt_(e.getChild('published', atom)) || txt_(e.getChild('updated', atom)), summary: txt_(e.getChild('summary', atom)) || txt_(e.getChild('content', atom)) });
      });
    } else {
      var ch = root.getChild('channel');
      if (ch) ch.getChildren('item').forEach(function (e) {
        items.push({ title: txt_(e.getChild('title')), link: txt_(e.getChild('link')), date: txt_(e.getChild('pubDate')), summary: txt_(e.getChild('description')) });
      });
    }
    return items.map(function (i) { i.source = src.name; i.tier = src.tier; i.summary = String(i.summary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400); return i; });
  } catch (e) { log_('Research', 'WARN', 'Feed failed: ' + src.name, { error: String(e) }); return []; }
}
function txt_(el) { return el ? el.getText().trim() : ''; }

var TOPIC_HINTS = [
  [/\b(tutorial|how to|guide|step)/i, 'Tutorials'], [/\b(vs\.?|versus|compared|comparison|alternative)/i, 'Comparisons'],
  [/\b(review|hands-on|tested)/i, 'Reviews'], [/\b(free|open[- ]source|no cost)/i, 'Free AI Tools'],
  [/\b(security|phishing|scam|breach|malware|privacy)/i, 'Cybersecurity'], [/\b(agent|automation|workflow|automate)/i, 'AI Automation'],
  [/\b(productivity|notes|email|calendar|spreadsheet)/i, 'Productivity'], [/\b(robot|quantum|chip|glasses|wearable|future)/i, 'Emerging Tech'],
  [/\bchatgpt|openai\b/i, 'ChatGPT'], [/\bclaude|anthropic\b/i, 'Claude AI'], [/\bgemini\b/i, 'Google Gemini']
];

function scoreItem_(it) {
  var s = 0, title = it.title + ' ' + it.summary;
  s += (4 - it.tier) * 3;                                              // official sources first
  var age = it.date ? (Date.now() - new Date(it.date).getTime()) / 36e5 : 48;
  s += age < 6 ? 9 : age < 24 ? 5 : age < 72 ? 3 : 0;                  // freshness: breaking items jump the queue
  if (/\b(launch|announce|introduc|release|new|update|available|free)\b/i.test(title)) s += 3;
  if (/\b(ai|gpt|chatgpt|openai|claude|anthropic|gemini|copilot|notebooklm|llms?|models?|agents?|tools?|apps?|software|chatbots?|android|chrome|windows|browser|security|privacy|phishing|passkeys?|passwords?|malware|scams?|search|chips?|robots?|coding|developers?)\b/i.test(title)) s += 3; else s -= 10;   // must be clearly on-niche
  if (BF.SENSITIVE.test(title)) s -= 6;
  if (/\b(opinion|rumou?r|leak|allegedly|reportedly)\b/i.test(title)) s -= 4;  // no rumours as fact
  // corporate PR with little reader value (offices, hiring, fellowships, events, awards) is not ByteFront material
  if (/\b(office|offices|campus|neighbou?rs?|fellowship|hiring|careers?|award|anniversary|celebrat\w*|intensive|summit|conference recap|grants?|donat\w*|philanthrop\w*|policymakers?|grant program\w*|funds?|funding|funded|fund\w* research|researchers? (get|receive)|workforce|scholarships?|nonprofits?|human rights|defenders?|honou?ring|indie|games?|gaming|students? program\w*|community|diversity|sustainab\w*)\b/i.test(it.title)) s -= 12;
  return s;
}

function categorise_(it) {
  var t = it.title + ' ' + it.summary;
  for (var i = 0; i < TOPIC_HINTS.length; i++) if (TOPIC_HINTS[i][0].test(t)) return TOPIC_HINTS[i][1];
  return 'AI News';
}

/** Research run: pull feeds, score, dedupe, add candidates to Queue. */
function runResearch() {
  if (stopped_()) return;
  var want = cfg_('research_items_per_run', 8), all = [];
  SOURCES.forEach(function (s) { all = all.concat(fetchFeed_(s)); });
  all = all.filter(function (i) { return i.title && i.link; });
  all.forEach(function (i) { i.score = scoreItem_(i); });
  all.sort(function (a, b) { return b.score - a.score; });
  var added = 0, seen = {};
  rows_('Seen').forEach(function (r) { seen[r.fingerprint] = 1; });
  rows_('Published').forEach(function (r) { seen[fingerprint_(r.title)] = 1; });
  rows_('Queue').forEach(function (r) { seen[fingerprint_(r.topic)] = 1; });
  for (var i = 0; i < all.length && added < want; i++) {
    var it = all[i];
    if (it.score < 15) break;                       // sorted by score: nothing below this is worth queueing on an hourly run
    var fp = fingerprint_(it.title);
    if (seen[fp]) continue;
    seen[fp] = 1;
    var cat = categorise_(it);
    var id = 'Q' + Utilities.formatDate(new Date(), 'UTC', 'yyMMddHHmm') + '-' + (added + 1);
    appendObj_('Queue', { id: id, status: 'candidate', created: new Date(), category: cat, topic: it.title, focus_keyword: '', angle: it.summary, source_urls: it.link, source_name: it.source, tier: it.tier, score: it.score, updated: new Date() });
    markSeen_(it.title); added++;
  }
  // Evergreen balance: ensure the queue always has evergreen tutorial/guide candidates from keyword research
  var ever = rows_('Queue').filter(function (r) { return r.status === 'candidate' && /Tutorials|Guides|Comparisons|Free AI Tools/.test(r.category); }).length;
  if (ever < 3) addEvergreenCandidates_(3 - ever);
  log_('Research', 'INFO', 'Research run complete', { fetched: all.length, added: added });
  dash_('Queue candidates', rows_('Queue').filter(function (r) { return r.status === 'candidate'; }).length);
}

/** Google Suggest (public autocomplete endpoint) for long-tail ideas — real queries people type, no invented volumes. */
function suggest_(q) {
  try {
    var r = UrlFetchApp.fetch('https://suggestqueries.google.com/complete/search?client=firefox&hl=en&q=' + encodeURIComponent(q), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return [];
    return JSON.parse(r.getContentText())[1] || [];
  } catch (e) { return []; }
}

function runKeywords() {
  if (stopped_()) return;
  var known = {}; rows_('Keywords').forEach(function (r) { known[r.keyword] = true; });
  var added = 0, seeds = SEEDS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 6);
  seeds.forEach(function (seed) {
    suggest_(seed).forEach(function (k) {
      if (!known[k] && k.length > 10 && !BF.SENSITIVE.test(k)) { appendObj_('Keywords', { keyword: k, seed: seed, first_seen: new Date() }); known[k] = true; added++; }
    });
    Utilities.sleep(400);
  });
  log_('Keywords', 'INFO', 'Keyword discovery complete', { added: added });
}

function addEvergreenCandidates_(n) {
  var kws = rows_('Keywords').filter(function (r) { return !r.used_in_post; });
  kws.sort(function () { return Math.random() - 0.5; });
  var added = 0;
  for (var i = 0; i < kws.length && added < n; i++) {
    var k = kws[i].keyword;
    if (isSeen_(k)) continue;
    var cat = /\bvs\b|versus|alternative/.test(k) ? 'Comparisons' : /^how to|tutorial|guide/.test(k) ? 'Tutorials' : /free/.test(k) ? 'Free AI Tools' : 'Guides';
    var id = 'E' + Utilities.formatDate(new Date(), 'UTC', 'yyMMddHHmm') + '-' + (added + 1);
    appendObj_('Queue', { id: id, status: 'candidate', created: new Date(), category: cat, topic: k, focus_keyword: k, angle: 'Evergreen search query from Google Suggest', source_urls: '', source_name: 'keyword-research', tier: 2, score: 8, updated: new Date() });
    setCell_('Keywords', kws[i]._row, 'used_in_post', id);
    markSeen_(k); added++;
  }
}

// ===== Writer.gs =====
/** Agent 4 — Content Writing, Agent 5 — Fact-Checking, Agents 7/8/9 — SEO/AEO/GEO build (Gemini free tier) */

function geminiKey_() { return PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || ''; }

function gemini_(prompt, jsonSchema, quality) {
  if (!geminiKey_()) throw new Error('GEMINI_API_KEY not set in Script Properties');
  if (countToday_('Gemini', 'call') >= cfg_('max_gemini_calls_per_day', 60)) throw new Error('Daily Gemini call cap reached');
  var body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5, maxOutputTokens: 16384 } };
  if (jsonSchema) { body.generationConfig.responseMimeType = 'application/json'; body.generationConfig.responseSchema = jsonSchema; }
  // Model chain: best free model first, lighter fallbacks when it is busy, rate-limited or unavailable for this key.
  var pref = cfg_('gemini_model', ''); if (/gemini-2\.5|flash-lite/.test(pref)) pref = '';
  // quality=true (writing/rewriting): strongest free model first - slower but far more original; otherwise the fast model.
  var chain = (quality ? [pref, 'gemini-flash-latest', 'gemini-3.5-flash', BF.GEMINI_MODEL] : [BF.GEMINI_MODEL, 'gemini-3.5-flash']).filter(function (m, i, a) { return m && a.indexOf(m) === i; });
  var res, lastErr = '';
  for (var mi = 0; mi < chain.length; mi++) {
    res = UrlFetchApp.fetch(BF.GEMINI_ENDPOINT + chain[mi] + ':generateContent?key=' + geminiKey_(), { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
    log_('Gemini', 'INFO', 'call ' + chain[mi], { status: res.getResponseCode() });
    if (res.getResponseCode() === 200) break;
    lastErr = 'Gemini error ' + res.getResponseCode() + ' (' + chain[mi] + '): ' + res.getContentText().slice(0, 200);
    if (res.getResponseCode() === 400) break;   // bad request: another model will not help
  }
  if (res.getResponseCode() === 429) throw new Error('Gemini quota exceeded (429) - pausing until next run');
  if (res.getResponseCode() !== 200) throw new Error(lastErr);
  var out = JSON.parse(res.getContentText());
  var text = out.candidates && out.candidates[0] && out.candidates[0].content.parts.map(function (p) { return p.text; }).join('');
  if (!text) throw new Error('Empty Gemini response');
  return jsonSchema ? JSON.parse(text) : text;
}

/** Fetch readable text from a source URL (primary-source grounding for the writer and fact-checker). */
function pageText_(url, maxChars) {
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (ByteFrontBot)' } });
    if (r.getResponseCode() !== 200) return '';
    var h = r.getContentText();
    h = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, ' ');
    var m = /<article[\s\S]*?<\/article>|<main[\s\S]*?<\/main>/i.exec(h); if (m) h = m[0];
    return h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxChars || 6000);
  } catch (e) { return ''; }
}

var ARTICLE_SCHEMA = {
  type: 'OBJECT', properties: {
    title: { type: 'STRING' }, description: { type: 'STRING' }, focus_keyword: { type: 'STRING' },
    labels: { type: 'ARRAY', items: { type: 'STRING' } },
    direct_answer: { type: 'STRING' },
    body_html: { type: 'STRING' },
    takeaways: { type: 'ARRAY', items: { type: 'STRING' } },
    faq: { type: 'ARRAY', items: { type: 'OBJECT', properties: { q: { type: 'STRING' }, a: { type: 'STRING' } }, required: ['q', 'a'] } },
    sources: { type: 'ARRAY', items: { type: 'OBJECT', properties: { title: { type: 'STRING' }, url: { type: 'STRING' } }, required: ['title', 'url'] } },
    image_alt: { type: 'STRING' },
    image_query: { type: 'STRING' }
  }, required: ['title', 'description', 'focus_keyword', 'labels', 'direct_answer', 'body_html', 'takeaways', 'faq', 'sources', 'image_alt', 'image_query']
};

/** ByteFront free tools the writer may link to. At most one, and only when the article topic makes it genuinely useful. */
var TOOL_LINKS = ['FREE BYTEFRONT TOOLS (use AT MOST ONE of these as an internal link, and only if it is directly useful for this article\'s topic; otherwise use none):',
  'AI Prompt Builder (prompt writing for ChatGPT, Claude, Gemini) | https://bytefront.blogspot.com/p/ai-prompt-builder.html',
  'AI Token Counter (tokens, context windows) | https://bytefront.blogspot.com/p/ai-token-counter.html',
  'AI API Cost Calculator (model API pricing) | https://bytefront.blogspot.com/p/ai-api-cost-calculator.html',
  'Password Generator (account security, passwords) | https://bytefront.blogspot.com/p/password-generator.html',
  'EXIF Remover (photo privacy, metadata) | https://bytefront.blogspot.com/p/exif-remover.html',
  'Image Compressor (image size, web performance) | https://bytefront.blogspot.com/p/compress-image.html',
  'QR Code Generator (QR codes, Wi-Fi sharing) | https://bytefront.blogspot.com/p/qr-code-generator.html',
  'Merge PDF (PDF documents) | https://bytefront.blogspot.com/p/merge-pdf.html',
  'JSON Formatter (JSON, developer APIs) | https://bytefront.blogspot.com/p/json-formatter.html',
  'UTM Builder (campaign links, analytics) | https://bytefront.blogspot.com/p/utm-builder.html',
  'Meta Tag Generator (SEO tags, link previews) | https://bytefront.blogspot.com/p/meta-tag-generator.html',
  'Text Cleaner (tidying copied text) | https://bytefront.blogspot.com/p/text-cleaner.html'].join('\n');

function writerPrompt_(q, research, internal) {
  return [
    'You are the Content Writing Agent for ByteFront, an international AI & technology magazine (audience: US, UK, Canada, Australia, Europe, UAE, Singapore). Write in professional, natural, easy-to-understand English (US spelling).',
    'TASK: Write an original, genuinely useful article. Category: ' + q.category + '. Topic: ' + q.topic + '. Focus keyword: ' + (q.focus_keyword || q.topic) + '. Angle/context: ' + q.angle,
    'STRICT RULES: (1) Use ONLY facts present in the RESEARCH MATERIAL below. If a detail (price, date, feature, availability) is not in the material, do not state it. (2) Never invent first-hand testing, personal experience, quotes, statistics or expert opinions. (3) No clickbait, no filler, no keyword stuffing, no phrases like "in today\'s fast-paced world". (4) Answer the main question in the first 2 sentences (direct_answer). (5) Use question-based H2/H3 headings where natural, short paragraphs, lists, and a comparison table when comparing. (6) Length: body_html MUST contain at least 900 words (target 1000-1400). Reach that length with real substance from the material - background, how it works, who it affects, practical steps, limitations - never with filler or repetition. (7) body_html must be clean HTML using only p, h2, h3, ul, ol, li, table, thead, tbody, tr, th, td, strong, em, a, code, pre, blockquote. No h1, no inline styles, no images. (8) Include 2-3 contextual internal links from the INTERNAL LINKS list where relevant, as <a href="URL">anchor</a>. (9) sources: 2-6 reliable references taken from the research material URLs only. (10) labels: first label must be the category (' + q.category + '); add 1-3 of: ' + BF.CATEGORIES.join(', ') + '. (11) description: 140-160 characters, contains the focus keyword naturally. (12) title: compelling but accurate, contains the focus keyword, under 70 characters if possible. Write your OWN headline: never reuse or lightly edit the source headline. ByteFront is an independent magazine, so always write about companies in the third person - never "we", "our" or "introducing" in the voice of the company, in the title or the body. (13) image_query: 2-4 concrete, visual English words describing a REAL photograph that fits this article for a stock-photo search (e.g. "laptop coffee desk", "smartphone chat app", "padlock keyboard"); never brand names or abstract concepts. image_alt: a descriptive alt text for that photo.',
    'INTERNAL LINKS (title | url):\n' + internal + '\n' + TOOL_LINKS,
    'RESEARCH MATERIAL:\n' + research
  ].join('\n\n');
}

function internalLinks_(category) {
  var pub = rows_('Published').filter(function (r) { return r.status === 'live'; });
  pub.sort(function (a, b) { return (String(b.labels).indexOf(category) > -1) - (String(a.labels).indexOf(category) > -1); });
  return pub.slice(0, 12).map(function (r) { return r.title + ' | ' + r.url; }).join('\n') || '(none yet)';
}

function gatherResearch_(q) {
  var urls = String(q.source_urls || '').split(/[\s,]+/).filter(String).slice(0, 3), parts = [];
  urls.forEach(function (u) { var t = pageText_(u, 5000); if (t) parts.push('SOURCE: ' + u + '\n' + t); });
  // Add Google News context for the topic (titles + links only; the writer may cite those URLs)
  try {
    var feed = fetchFeed_({ name: 'gnews', url: 'https://news.google.com/rss/search?q=' + encodeURIComponent(q.topic) + '&hl=en-US&gl=US&ceid=US:en', tier: 3 }).slice(0, 6);
    if (feed.length) parts.push('RELATED COVERAGE (title — url):\n' + feed.map(function (i) { return i.title + ' — ' + i.link; }).join('\n'));
  } catch (e) {}
  return parts.join('\n\n---\n\n') || 'No source text could be fetched. Write only general, widely-known, verifiable information and cite official product pages.';
}

/** True-ish (returns the matching title) when a topic shares 2+ distinctive words with something already drafted/published in the last 10 days. */
function topicWords_(t) {
  var stop = /^(with|from|that|this|your|their|what|when|into|more|about|using|google|gemini|openai|chatgpt|claude|anthropic|microsoft|comes?|brings?|bringing|introducing|launch(es|ed)?|new|news|adds?|gets?|update[sd]?|feature[sd]?|tools?|apps?|model[s]?|here|have|will|than|also|first|latest|best|free|guide|explained|works?|make|create|ways?)$/;
  return String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 4 && !stop.test(w); });
}
function similarTopic_(topic) {
  var a = topicWords_(topic), cutoff = Date.now() - 10 * 864e5, hit = '';
  rows_('Queue').forEach(function (r) {
    if (hit || !/^(writing|drafted|checking|verified|approved|publishing|draft_in_blogger|published|needs_approval)$/.test(r.status)) return;
    if (r.updated && new Date(r.updated).getTime() < cutoff) return;
    var b = topicWords_(r.topic), shared = a.filter(function (w) { return b.indexOf(w) > -1; });
    if (shared.length >= 2) hit = String(r.topic).slice(0, 80);
  });
  return hit;
}

/** Draft the next candidate in the queue. Saves JSON to Drive and moves status to "drafted". */
/** Fresh announcement from an official source (tier 1, under ~6 hours old when found). */
function isBreaking_(q) { return Number(q.tier) === 1 && Number(q.score) >= 24 && /^Q/.test(String(q.id)); }
function dailyCap_(q) { return cfg_('max_articles_per_day', 2) + (q && isBreaking_(q) ? 1 : 0); }
function runWriterForce() { runWriter(true); }   // manual test run: ignores the daily cap
function runWriter(force) {
  if (stopped_()) return;
  if (force !== true && rows_('Queue').filter(function (r) { return r.status === 'verified' || r.status === 'drafted'; }).length) return;   // finish what is in flight first
  // news candidates older than 3 days are no longer news
  rows_('Queue').forEach(function (r) { if (r.status === 'candidate' && /^Q/.test(r.id) && r.created && Date.now() - new Date(r.created).getTime() > 72 * 36e5) setCell_('Queue', r._row, 'status', 'stale'); });
  var cands = rows_('Queue').filter(function (r) { return r.status === 'candidate'; }).sort(function (a, b) { return b.score - a.score; }), cand = null;
  for (var ci = 0; ci < cands.length && !cand; ci++) {
    var dup = similarTopic_(cands[ci].topic);
    if (dup) { setCell_('Queue', cands[ci]._row, 'status', 'duplicate_topic'); setCell_('Queue', cands[ci]._row, 'notes', 'already covered: ' + dup); }
    else cand = cands[ci];
  }
  if (!cand) return log_('Writer', 'INFO', 'No candidates in queue');
  var cap = dailyCap_(cand);   // breaking official news gets one extra slot per day
  if (force !== true && (countToday_('Writer', 'drafted') >= 2 * cap || countToday_('Publisher', 'posted') >= cap)) return;   // up to 2 attempts per allowed article (QA rejects some)
  setCell_('Queue', cand._row, 'status', 'writing'); setCell_('Queue', cand._row, 'updated', new Date());
  try {
    var research = gatherResearch_(cand);
    var art = gemini_(writerPrompt_(cand, research, internalLinks_(cand.category)), ARTICLE_SCHEMA, true);
    // Length guard: small free models tend to write short - expand once from the same research before QA sees it.
    var wc = function (h) { return String(h || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(String).length; };
    var minW = cfg_('min_words', 700) + 150;
    for (var pass = 0; pass < 2 && wc(art.body_html) < minW; pass++) {
      var ex = gemini_(['You are the Content Writing Agent for ByteFront. The ARTICLE BODY below is too short (' + wc(art.body_html) + ' words). Rewrite it as a complete article of 1000-1300 words.',
        'Keep every existing fact, heading and link. Add depth ONLY from the RESEARCH MATERIAL: background and context, how it works step by step, who it is for, practical how-to guidance, limitations and what is still unknown. Do not invent facts, testing, quotes, prices or dates. No filler, no repetition. Clean HTML only (p, h2, h3, ul, ol, li, table, thead, tbody, tr, th, td, strong, em, a, code, blockquote).',
        'TITLE: ' + art.title, 'ARTICLE BODY:\n' + art.body_html, 'RESEARCH MATERIAL:\n' + research].join('\n\n'), { type: 'OBJECT', properties: { body_html: { type: 'STRING' } }, required: ['body_html'] }, true);
      if (ex && ex.body_html && wc(ex.body_html) > wc(art.body_html)) art.body_html = ex.body_html; else break;
    }
    art.queue_id = cand.id; art.category = cand.category; art.research_excerpt = research.slice(0, 12000);
    var orep = ensureOriginal_(art);   // own voice, no source wording
    art.originality = { overlap: orep.overlap, voice: orep.voice.length };
    var fid = saveFile_(cand.id + '-draft.json', JSON.stringify(art));
    setCell_('Queue', cand._row, 'draft_json_file', fid);
    setCell_('Queue', cand._row, 'focus_keyword', art.focus_keyword);
    setCell_('Queue', cand._row, 'status', 'drafted');
    setCell_('Queue', cand._row, 'updated', new Date());
    log_('Writer', 'INFO', 'drafted ' + cand.id, { title: art.title });
  } catch (e) {
    setCell_('Queue', cand._row, 'status', 'candidate'); setCell_('Queue', cand._row, 'notes', 'writer error: ' + e);
    log_('Writer', 'ERROR', 'Draft failed ' + cand.id, { error: String(e) });
  }
}

var CHECK_SCHEMA = { type: 'OBJECT', properties: { verdict: { type: 'STRING' }, unsupported_claims: { type: 'ARRAY', items: { type: 'STRING' } }, fixes_html: { type: 'STRING' }, sensitive: { type: 'BOOLEAN' }, policy_violation: { type: 'BOOLEAN' }, policy_reason: { type: 'STRING' }, off_niche: { type: 'BOOLEAN' }, notes: { type: 'STRING' } }, required: ['verdict', 'unsupported_claims', 'sensitive', 'policy_violation', 'notes'] };

/** Hard block-list for content Google Publisher Policies (AdSense) never monetise. Deterministic, runs on title + body. */
var POLICY_BLOCK = /\b(porn\w*|xxx|nudes?|escorts?|sex (video|chat|tape)|casino|sports? betting|bet(ting)? tips|crack(ed)? (version|software|apk)|keygen|serial key|torrent|pirated?|free (netflix|premium) accounts?|mod apk|hack (a |an |someone'?s )?(facebook|instagram|whatsapp|wifi|account)|carding|buy (weed|drugs|followers|backlinks)|vap(e|ing) (juice|shop)|firearms? for sale|payday loans?|get rich quick)\b/i;

/** Fact-check the newest draft: claims vs. research material, source URL liveness, length, sensitivity. */
function runFactCheck() {
  if (stopped_()) return;
  var d = rows_('Queue').filter(function (r) { return r.status === 'drafted'; })[0];
  if (!d) return;
  setCell_('Queue', d._row, 'status', 'checking');
  try {
    var art = JSON.parse(readFile_(d.draft_json_file));
    var words = art.body_html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(String).length;
    var issues = [];
    if (words < cfg_('min_words', 700)) issues.push('too short: ' + words + ' words');
    var orep = originalityReport_(art);
    if (orep.overlap > 0.15) issues.push('too close to source wording: ' + Math.round(orep.overlap * 100) + '% overlap');
    if (orep.voice.length) issues.push('company first-person voice: ' + orep.voice[0]);
    var ti = titleIssues_(art.title, d.topic);
    if (ti.length) { var nt = freshTitle_(art, d.topic); if (nt) art.title = nt; ti = titleIssues_(art.title, d.topic); if (ti.length) issues.push('headline: ' + ti.join(', ')); }
    // URL liveness
    art.sources = (art.sources || []).filter(function (s) {
      try { var r = UrlFetchApp.fetch(s.url, { muteHttpExceptions: true, followRedirects: true }); return r.getResponseCode() < 400; } catch (e) { return false; }
    });
    if (art.sources.length < 1) issues.push('no live sources');
    var check = gemini_(['You are the Fact-Checking and Editorial Quality Agent. Compare the ARTICLE against the RESEARCH MATERIAL.',
      'Return verdict "pass" only if every specific factual claim (names, dates, prices, features, availability, statistics) is supported by the material or is general, widely-known knowledge; otherwise "fail" and list unsupported_claims. If the article can be fixed by deleting or softening unsupported sentences, return the corrected full body_html in fixes_html and verdict "fixed". Set sensitive=true if the topic is controversial, legal, political, medical, financial advice or otherwise needs human approval. Also flag clickbait, invented testing/quotes, or duplicated content from sources (copying sentences verbatim). Set policy_violation=true (and explain in policy_reason) if the article contains, promotes or links to anything Google Publisher Policies do not allow ads on: adult or sexual content; shocking, graphic or violent content; hate, harassment or bullying; dangerous or illegal acts (drugs, weapons, hacking or cracking instructions, malware, piracy, circumventing paywalls or copyright); deceptive or misleading claims, impersonation or fake endorsements; unreliable medical, health or financial claims; gambling; tobacco or recreational drugs; election or sensitive-event misinformation; anything unsuitable for a general family audience. Sentences that merely point the reader to another ByteFront article (internal links to bytefront.blogspot.com) are navigation, not factual claims: never list them as unsupported. Set off_niche=true if the article is NOT primarily useful to a general reader interested in AI, software and apps, consumer technology, cybersecurity awareness or digital productivity - for example video-game release round-ups, corporate philanthropy, grants, workforce or education programmes, awards, hiring, events, human-rights or policy advocacy, company culture pieces.',
      'ARTICLE TITLE: ' + art.title, 'ARTICLE BODY:\n' + art.body_html, 'RESEARCH MATERIAL:\n' + (art.research_excerpt || '')].join('\n\n'), CHECK_SCHEMA);
    if (check.verdict === 'fixed' && check.fixes_html) art.body_html = check.fixes_html;
    if (check.verdict === 'fail') issues.push('unsupported: ' + check.unsupported_claims.join('; '));
    if (check.off_niche) issues.push('off-niche topic for ByteFront');
    if (check.policy_violation) issues.push('publisher-policy risk: ' + (check.policy_reason || 'flagged by reviewer'));
    var pb = POLICY_BLOCK.exec(art.title + ' ' + String(art.body_html).replace(/<[^>]+>/g, ' '));
    if (pb) issues.push('publisher-policy block-list term: ' + pb[0]);
    var sensitive = !!check.sensitive || BF.SENSITIVE.test(art.title);
    setCell_('Queue', d._row, 'draft_json_file', saveFile_(d.id + '-draft.json', JSON.stringify(art)));
    if (issues.length) {
      setCell_('Queue', d._row, 'status', 'rejected'); setCell_('Queue', d._row, 'notes', issues.join(' | '));
      log_('FactCheck', 'WARN', 'Rejected ' + d.id, { issues: issues });
    } else {
      setCell_('Queue', d._row, 'status', sensitive ? 'needs_approval' : 'verified');
      setCell_('Queue', d._row, 'notes', check.notes);
      if (sensitive) appendObj_('Approvals', { queue_id: d.id, title: art.title, reason: 'Sensitive/controversial topic — human approval required' });
      log_('FactCheck', 'INFO', 'Verified ' + d.id + (sensitive ? ' (needs approval)' : ''), { words: words });
    }
    setCell_('Queue', d._row, 'updated', new Date());
  } catch (e) {
    setCell_('Queue', d._row, 'status', 'drafted'); log_('FactCheck', 'ERROR', 'Check failed ' + d.id, { error: String(e) });
  }
}

/** Agents 7/8/9 — assemble final HTML with answer box, takeaways, FAQ (FAQPage schema is generated by the theme), sources. */
function buildHtml_(art, noImage) {
  var esc = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var h = '';
  if (!noImage) { var fi = featuredImage_(art); art.photo_id = fi.photo_id; h = fi.html; }   // real, credited stock photo - template only as fallback
  h += '<div class="bf-answer"><strong>In short:</strong> ' + art.direct_answer + '</div>';
  h += art.body_html;
  if (art.takeaways && art.takeaways.length) h += '<div class="bf-takeaways"><h2>Key takeaways</h2><ul>' + art.takeaways.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
  if (art.faq && art.faq.length) h += '<div class="bf-faq"><h2>Frequently asked questions</h2>' + art.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + f.a + '</p></details>'; }).join('') + '</div>';
  if (art.sources && art.sources.length) h += '<div class="bf-sources"><h2>Sources</h2><ol>' + art.sources.map(function (s) { return '<li><a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.title) + '</a></li>'; }).join('') + '</ol></div>';
  return h;
}

// ===== Originality.gs =====
/**
 * Editorial originality gate (Agent 5 support).
 * ByteFront must never publish a spun copy of a source: articles are written in the magazine's own
 * third-person voice and may not reuse runs of the source's wording. These checks are deterministic
 * (no AI call) and run before anything reaches Blogger.
 */
function plain_(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Share (0..1) of the article's 6-word sequences that also appear in the research material. */
function overlap_(html, research) {
  var a = plain_(html).split(' '), src = ' ' + plain_(research) + ' ';
  if (a.length < 40 || src.length < 200) return 0;
  var hit = 0, total = 0;
  for (var i = 0; i + 6 <= a.length; i += 2) { total++; if (src.indexOf(' ' + a.slice(i, i + 6).join(' ') + ' ') > -1) hit++; }
  return total ? hit / total : 0;
}

/** Sentences written in a company's own voice ("we", "our") outside quotation marks. */
function voiceIssues_(html) {
  var text = String(html || '').replace(/<blockquote[\s\S]*?<\/blockquote>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/["“][^"”]{0,400}["”]/g, ' ');
  return (text.match(/[^.!?]*\b(we|we're|we’re|we've|our|ours)\b[^.!?]*[.!?]/gi) || []).map(function (s) { return s.trim().slice(0, 160); });
}

function originalityReport_(art) {
  var all = (art.direct_answer || '') + ' ' + (art.body_html || '');
  return { overlap: overlap_(all, art.research_excerpt || ''), voice: voiceIssues_(all) };
}
function originalityOk_(rep) { return rep.overlap <= 0.15 && rep.voice.length === 0; }

/** One rewrite pass in ByteFront's own voice. Returns true if the article changed. */
function rewriteOriginal_(art) {
  var out = gemini_([
    'You are a senior journalist at ByteFront, an independent technology magazine. The DRAFT below stays too close to its source material. Rewrite it completely in your own words.',
    'RULES: (1) Third person only. Report what the company says ("OpenAI says...", "according to Google...", "the company reports..."). Never write "we" or "our" unless inside a short, clearly attributed direct quote. (2) Do not reuse the source wording: no more than five consecutive words may match the SOURCE MATERIAL. Change the sentence structure and the order of ideas, do not just swap synonyms. (3) Keep every fact, number, name and link exactly accurate; add nothing that is not in the source material. (4) Organise the piece for a reader, not as a press release: what happened, how it works, who it matters to, limits and open questions. (5) Keep question-style H2/H3 headings, short paragraphs and any internal links. Same length or longer (at least 900 words). Clean HTML only (p, h2, h3, ul, ol, li, table, thead, tbody, tr, th, td, strong, em, a, code, blockquote). (6) direct_answer: two original sentences answering the main question.',
    'TITLE: ' + art.title, 'DRAFT direct_answer: ' + art.direct_answer, 'DRAFT body_html:\n' + art.body_html, 'SOURCE MATERIAL:\n' + (art.research_excerpt || '')
  ].join('\n\n'), { type: 'OBJECT', properties: { direct_answer: { type: 'STRING' }, body_html: { type: 'STRING' } }, required: ['direct_answer', 'body_html'] }, true);
  var wc = function (h) { return String(h || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(String).length; };
  if (!out || !out.body_html || wc(out.body_html) < 0.8 * wc(art.body_html)) return false;
  art.body_html = out.body_html; if (out.direct_answer) art.direct_answer = out.direct_answer;
  return true;
}

/** Make an article pass the gate (up to 2 rewrites). Returns the final report. */
function ensureOriginal_(art) {
  var rep = originalityReport_(art);
  for (var i = 0; i < 2 && !originalityOk_(rep); i++) { if (!rewriteOriginal_(art)) break; rep = originalityReport_(art); }
  return rep;
}

/** Re-check every engine draft already in Blogger; rewrite the ones that fail, and report. Drafts that still fail are left as drafts and flagged. */
function reviseDrafts() {
  var summary = [];
  rows_('Queue').filter(function (q) { return q.status === 'draft_in_blogger' && q.blogger_post_id; }).forEach(function (q) {
    try {
      var art = JSON.parse(readFile_(q.draft_json_file));
      var before = originalityReport_(art), rep = before, changed = false;
      if (!originalityOk_(before)) { rep = ensureOriginal_(art); changed = true; }
      if (changed) {
        saveFile_(q.id + '-draft.json', JSON.stringify(art));
        var post = bloggerApi_('get', '/posts/' + q.blogger_post_id, null, 'view=ADMIN');
        var fig = (/^\s*<figure class="bf-featured">[\s\S]*?<\/figure>/.exec(post.content || '') || [''])[0];
        var html = buildHtml_(art, true);
        bloggerApi_('patch', '/posts/' + q.blogger_post_id, { content: fig + html });
      }
      var ok = originalityOk_(rep);
      setCell_('Queue', q._row, 'notes', 'originality: overlap ' + Math.round(rep.overlap * 100) + '%, company-voice sentences ' + rep.voice.length + (ok ? ' (OK)' : ' (NEEDS HUMAN EDIT)'));
      log_('Editor', ok ? 'INFO' : 'WARN', 'Originality ' + (ok ? 'OK ' : 'FAILED ') + q.id, { before: Math.round(before.overlap * 100) + '% / ' + before.voice.length, after: Math.round(rep.overlap * 100) + '% / ' + rep.voice.length, rewritten: changed });
      summary.push(q.id + ':' + (ok ? 'ok' : 'fail'));
    } catch (e) { log_('Editor', 'ERROR', 'reviseDrafts failed ' + q.id, { error: String(e) }); summary.push(q.id + ':error'); }
  });
  return summary.join(', ');
}

/** Publish engine drafts that pass the originality gate (max n per run, oldest first). */
function publishGoodDrafts(n) {
  n = (typeof n === 'number') ? n : 2;
  var done = 0;
  rows_('Queue').filter(function (q) { return q.status === 'draft_in_blogger' && q.blogger_post_id && /\(OK\)/.test(String(q.notes)); }).forEach(function (q) {
    if (done >= n) return;
    try {
      var p = bloggerApi_('post', '/posts/' + q.blogger_post_id + '/publish');
      setCell_('Queue', q._row, 'status', 'published'); setCell_('Queue', q._row, 'post_url', p.url || ''); setCell_('Queue', q._row, 'updated', new Date());
      log_('Publisher', 'INFO', 'posted ' + q.id + ' LIVE (reviewed draft)', { url: p.url }); done++;
    } catch (e) { log_('Publisher', 'ERROR', 'publish draft failed ' + q.id, { error: String(e) }); }
  });
  return done + ' published';
}

/** Lists the Gemini models this API key can use (names only) in the Log sheet. */
function listGeminiModels() {
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + geminiKey_(), { muteHttpExceptions: true });
  var names = (JSON.parse(r.getContentText()).models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') > -1; }).map(function (m) { return m.name.replace('models/', ''); });
  log_('Manager', 'INFO', 'Gemini models available', { models: names.join(', ') });
  return names.join(', ');
}

/** Config helper: set a key in the Config sheet. */
function setConfig_(key, value) {
  var sh = ss_().getSheetByName('Config'), data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (String(data[i][0]).trim() === key) { sh.getRange(i + 1, 2).setValue(value); return; }
  sh.appendRow([key, value, '']);
}
function enableAutoPublish() { setConfig_('auto_publish', 'true'); log_('Manager', 'INFO', 'auto_publish enabled (owner request 2026-12-10): verified, original, non-sensitive articles go live automatically'); }
function disableAutoPublish() { setConfig_('auto_publish', 'false'); log_('Manager', 'INFO', 'auto_publish disabled'); }

/** Move an engine draft to Blogger's trash and mark it discarded in the Queue. */
function discardDraft_(queueId, reason) {
  var q = rows_('Queue').filter(function (r) { return r.id === queueId; })[0];
  if (!q || !q.blogger_post_id || q.status !== 'draft_in_blogger') return false;
  bloggerApi_('delete', '/posts/' + q.blogger_post_id, null, 'useTrash=true');
  setCell_('Queue', q._row, 'status', 'discarded'); setCell_('Queue', q._row, 'notes', reason || 'discarded'); setCell_('Queue', q._row, 'updated', new Date());
  rows_('Published').forEach(function (r) { if (String(r.post_id) === String(q.blogger_post_id)) setCell_('Published', r._row, 'status', 'discarded'); });
  log_('Editor', 'INFO', 'Discarded draft ' + queueId, { reason: reason });
  return true;
}
/** One-off editorial clean-up agreed with the owner on 2026-12-10. */
function curateDrafts1210() {
  discardDraft_('Q2612091141-8', 'off-niche corporate news (London offices)');
  ['Q2612091413-3', 'Q2612091413-4'].forEach(function (id) {
    var q = rows_('Queue').filter(function (r) { return r.id === id; })[0];
    if (q && q.status === 'draft_in_blogger') setCell_('Queue', q._row, 'notes', 'HOLD - same launch as the published Nano Banana 3 article; merge or publish later by hand');
  });
  return publishGoodDrafts(3);
}


// ===== v2.1 (2026-12-16): headline + niche gates, added after source-style headlines and off-niche posts went live =====
function titleWords_(t) {
  return String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 3 && !/^(the|and|for|with|how|what|new|more|your|you|are|its|from|that|this|will|can)$/.test(w); });
}
/** Deterministic headline checks: company voice, copied source headline, sloppy punctuation. */
function titleIssues_(title, sourceTitle) {
  var out = [], t = String(title || '').trim();
  if (/\b(we|we're|we’re|we've|we’ve|our|ours)\b/i.test(t)) out.push('first-person headline');
  if (/\.$/.test(t)) out.push('headline ends with a full stop');
  if (t.length > 95) out.push('headline too long');
  var a = titleWords_(t), b = titleWords_(sourceTitle);
  if (b.length >= 4) { var shared = b.filter(function (w) { return a.indexOf(w) > -1; }).length; if (shared / b.length >= 0.6) out.push('headline copies the source headline'); }
  return out;
}
/** Ask for an original third-person headline; returns '' when no acceptable one was produced. */
function freshTitle_(art, sourceTitle) {
  for (var i = 0; i < 2; i++) {
    try {
      var out = gemini_(['Write one original headline for an independent technology magazine article. Rules: third person (never "we", "our", "introducing", "meet"); plain and accurate, no hype words such as "biggest", "yet", "game-changing"; 45-75 characters; no full stop at the end; name the main product or topic; say what is new or what the reader learns. It must NOT reuse the phrasing of the SOURCE HEADLINE: keep only the product name and use different wording and structure for everything else.',
        'SOURCE HEADLINE: ' + sourceTitle, 'CURRENT HEADLINE (not acceptable): ' + art.title, 'ARTICLE SUMMARY: ' + (art.direct_answer || ''), 'FOCUS KEYWORD: ' + (art.focus_keyword || '')].join('\n'), { type: 'OBJECT', properties: { title: { type: 'STRING' } }, required: ['title'] });
      var t = String(out.title || '').replace(/\s+/g, ' ').replace(/\.$/, '').trim();
      if (t && !titleIssues_(t, sourceTitle).length) return t;
    } catch (e) {}
  }
  return '';
}

/** One-off clean-up 2026-12-16: move off-niche engine posts back to draft, give copied/first-person headlines an original one. */
function cleanup1216() {
  var res = { reverted: [], retitled: [], left: [] };
  var off = /indie games|quantum-ready workforce|human rights defenders/i;
  rows_('Queue').filter(function (q) { return q.status === 'published' && /^Q/.test(String(q.id)) && q.blogger_post_id; }).forEach(function (q) {
    try {
      var post = bloggerApi_('get', '/posts/' + q.blogger_post_id, null, 'view=ADMIN&fetchBody=false');
      if (off.test(post.title) || off.test(q.topic)) {
        bloggerApi_('post', '/posts/' + q.blogger_post_id + '/revert');
        setCell_('Queue', q._row, 'status', 'draft_in_blogger'); setCell_('Queue', q._row, 'notes', 'HOLD - off-niche, moved back to draft 2026-12-16');
        rows_('Published').forEach(function (r) { if (String(r.post_id) === String(q.blogger_post_id)) setCell_('Published', r._row, 'status', 'draft'); });
        res.reverted.push(post.title); return;
      }
      var ti = titleIssues_(post.title, q.topic);
      if (!ti.length) return;
      var art = { title: post.title }; try { art = JSON.parse(readFile_(q.draft_json_file)); art.title = post.title; } catch (e2) {}
      var t = freshTitle_(art, q.topic);
      if (!t) { res.left.push(post.title + ' [' + ti.join(', ') + ']'); return; }
      bloggerApi_('patch', '/posts/' + q.blogger_post_id, { title: t });
      rows_('Published').forEach(function (r) { if (String(r.post_id) === String(q.blogger_post_id)) setCell_('Published', r._row, 'title', t); });
      res.retitled.push(post.title + ' => ' + t);
    } catch (e) { res.left.push(String(q.topic).slice(0, 60) + ' ERROR ' + e); }
  });
  log_('Editor', 'INFO', 'cleanup1216', res);
  Logger.log(JSON.stringify(res, null, 1));
  return res;
}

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

// ===== Publish.gs =====
/** Agent 10 — Blogger Publishing (official Blogger API v3, authorised with the owner's own account) */

function bloggerApi_(method, path, payload, params) {
  var url = 'https://www.googleapis.com/blogger/v3/blogs/' + BF.BLOG_ID + path + (params ? '?' + params : '');
  var opt = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  if (payload) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(payload); }
  var res = UrlFetchApp.fetch(url, opt);
  if (res.getResponseCode() >= 300) throw new Error('Blogger API ' + res.getResponseCode() + ' ' + path + ': ' + res.getContentText().slice(0, 300));
  var t = res.getContentText();
  return t ? JSON.parse(t) : {};
}

function listPosts_(status) {
  var out = [], token = '';
  do {
    var r = bloggerApi_('get', '/posts', null, 'maxResults=50&fetchBodies=false&status=' + (status || 'live') + (token ? '&pageToken=' + token : ''));
    out = out.concat(r.items || []); token = r.nextPageToken || '';
  } while (token);
  return out;
}

function titleExists_(title) {
  var fp = fingerprint_(title);
  return listPosts_('live').concat(listPosts_('draft')).some(function (p) { return fingerprint_(p.title) === fp; });
}

/** Publish (or save as draft) the next verified article. Draft-first unless auto_publish=true. */
function runPublish() {
  if (stopped_()) return;
  var q = rows_('Queue').filter(function (r) { return r.status === 'verified' || r.status === 'approved'; })[0];
  if (!q) return;
  if (countToday_('Publisher', 'posted') >= dailyCap_(q)) return;
  setCell_('Queue', q._row, 'status', 'publishing');
  try {
    var art = JSON.parse(readFile_(q.draft_json_file));
    if (titleExists_(art.title)) { setCell_('Queue', q._row, 'status', 'duplicate'); return log_('Publisher', 'WARN', 'Duplicate title skipped', { title: art.title }); }
    var labels = (art.labels || []).filter(function (l) { return BF.CATEGORIES.indexOf(l) > -1; });
    if (labels.indexOf(q.category) === -1) labels.unshift(q.category);
    // draft-first: only auto_publish=true OR an explicit human approval publishes live
    var asDraft = !(cfg_('auto_publish', false) || q.status === 'approved');
    var post = bloggerApi_('post', '/posts', { kind: 'blogger#post', title: art.title, content: buildHtml_(art), labels: labels }, 'isDraft=' + asDraft);
    var words = art.body_html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(String).length;
    setCell_('Queue', q._row, 'status', asDraft ? 'draft_in_blogger' : 'published');
    setCell_('Queue', q._row, 'blogger_post_id', post.id); setCell_('Queue', q._row, 'post_url', post.url || ''); setCell_('Queue', q._row, 'updated', new Date());
    appendObj_('Published', { post_id: post.id, url: post.url || '', title: art.title, labels: labels.join(', '), published: post.published || '', last_updated: post.updated || '', focus_keyword: art.focus_keyword, word_count: words, status: asDraft ? 'draft' : 'live', photo_id: art.photo_id || '' });
    log_('Publisher', 'INFO', 'posted ' + q.id + (asDraft ? ' as DRAFT' : ' LIVE'), { title: art.title, url: post.url });
  } catch (e) {
    setCell_('Queue', q._row, 'status', 'verified'); setCell_('Queue', q._row, 'notes', 'publish error: ' + e);
    log_('Publisher', 'ERROR', 'Publish failed ' + q.id, { error: String(e) });
  }
}

/** Give engine drafts an original ByteFront headline when the draft still carries the source's own headline. */
function retitleDrafts() {
  var n = 0;
  rows_('Queue').filter(function (q) { return q.status === 'draft_in_blogger' && q.blogger_post_id; }).forEach(function (q) {
    try {
      var post = bloggerApi_('get', '/posts/' + q.blogger_post_id, null, 'view=ADMIN');
      var same = fingerprint_(post.title) === fingerprint_(q.topic) || /^(we|we're|we’re|our|introducing|bringing|see what)\b/i.test(post.title);
      if (!same) return;
      var art = JSON.parse(readFile_(q.draft_json_file));
      var out = gemini_(['Write one original headline for an independent technology magazine article. Rules: third person (never "we", "our", "introducing"); accurate, no clickbait; under 70 characters; must NOT reuse the wording of the SOURCE HEADLINE; include the main product or topic name.',
        'SOURCE HEADLINE: ' + q.topic, 'ARTICLE SUMMARY: ' + art.direct_answer, 'FOCUS KEYWORD: ' + (art.focus_keyword || '')].join('\n'), { type: 'OBJECT', properties: { title: { type: 'STRING' } }, required: ['title'] });
      var t = String(out.title || '').replace(/\s+/g, ' ').trim();
      if (!t || fingerprint_(t) === fingerprint_(q.topic)) return;
      bloggerApi_('patch', '/posts/' + q.blogger_post_id, { title: t });
      rows_('Published').forEach(function (r) { if (String(r.post_id) === String(q.blogger_post_id)) setCell_('Published', r._row, 'title', t); });
      log_('Editor', 'INFO', 'Retitled draft ' + q.id, { from: post.title, to: t }); n++;
    } catch (e) { log_('Editor', 'ERROR', 'retitle failed ' + q.id, { error: String(e) }); }
  });
  return n + ' drafts retitled';
}

/** Process decisions in the Approvals sheet (approve/reject) */
function runApprovals() {
  rows_('Approvals').forEach(function (a) {
    var dec = String(a['decision (approve/reject)'] || '').toLowerCase().trim();
    if (!dec || a.decided) return;
    var q = rows_('Queue').filter(function (r) { return r.id === a.queue_id; })[0];
    if (q) { setCell_('Queue', q._row, 'status', dec === 'approve' ? 'approved' : 'rejected'); setCell_('Queue', q._row, 'updated', new Date()); }
    setCell_('Approvals', a._row, 'decided', new Date());
    log_('Manager', 'INFO', 'Approval processed: ' + a.queue_id + ' → ' + dec);
  });
}

/** Sync the Published sheet with Blogger (catches drafts you published manually in the Blogger UI). */
function syncPublished() {
  var live = listPosts_('live'), known = {};
  rows_('Published').forEach(function (r) { known[String(r.post_id)] = r; });
  live.forEach(function (p) {
    if (known[String(p.id)]) {
      if (known[String(p.id)].status !== 'live') { setCell_('Published', known[String(p.id)]._row, 'status', 'live'); setCell_('Published', known[String(p.id)]._row, 'url', p.url); setCell_('Published', known[String(p.id)]._row, 'published', p.published); }
    } else {
      appendObj_('Published', { post_id: p.id, url: p.url, title: p.title, labels: (p.labels || []).join(', '), published: p.published, last_updated: p.updated, status: 'live' });
    }
  });
  dash_('Published articles (live)', live.length);
  dash_('Draft articles (Blogger)', listPosts_('draft').length);
}

/** Weekly backup: full JSON export of posts + pages to Drive. */
function runBackup() {
  var posts = [], token = '';
  do { var r = bloggerApi_('get', '/posts', null, 'maxResults=50&status=live&status=draft' + (token ? '&pageToken=' + token : '')); posts = posts.concat(r.items || []); token = r.nextPageToken || ''; } while (token);
  var pages = bloggerApi_('get', '/pages', null, 'fetchBodies=true').items || [];
  var name = 'backup-' + today_() + '.json';
  var id = saveFile_(name, JSON.stringify({ exported: new Date(), posts: posts, pages: pages }));
  log_('Manager', 'INFO', 'Backup saved to Files sheet: ' + name, { posts: posts.length, pages: pages.length, fileId: id });
  dash_('Last backup', today_());
}

// ===== Monitor.gs =====
/** Agent 11/12/13 support — Monitoring, Search Console, content refresh checks, AdSense readiness, reports */

function head_(url) {
  try { var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (ByteFrontBot)' } }); return r.getResponseCode(); } catch (e) { return 0; }
}

/** Site health: homepage, sitemap, robots, feed, recent posts' outbound links. */
function runMonitor() {
  if (cfg_('emergency_stop', false)) return;
  var checks = { 'Homepage': head_(BF.BLOG_URL + '/'), 'Sitemap': head_(BF.BLOG_URL + '/sitemap.xml'), 'Robots': head_(BF.BLOG_URL + '/robots.txt'), 'Feed': head_(BF.BLOG_URL + '/feeds/posts/default') };
  var bad = Object.keys(checks).filter(function (k) { return checks[k] !== 200; });
  dash_('Website health', bad.length ? 'ISSUES: ' + bad.join(', ') : 'OK');
  // Broken-link check on up to 5 least-recently-checked live posts
  var pub = rows_('Published').filter(function (r) { return r.status === 'live' && r.url; });
  pub.sort(function (a, b) { return new Date(a.last_checked || 0) - new Date(b.last_checked || 0); });
  pub.slice(0, 5).forEach(function (p) {
    var html = '';
    try { html = UrlFetchApp.fetch(p.url, { muteHttpExceptions: true }).getContentText(); } catch (e) {}
    var m = /<div class="post-body"[\s\S]*?<\/div>\s*<div class="ad-slot"/i.exec(html);
    var body = m ? m[0] : html;
    var links = (body.match(/href="(https?:\/\/[^"]+)"/g) || []).map(function (h) { return h.slice(6, -1); }).filter(function (u, i, a) { return a.indexOf(u) === i && u.indexOf('blogspot.com') === -1 && u.indexOf('google.com') === -1; }).slice(0, 15);
    var broken = links.filter(function (u) { var c = head_(u); return c === 0 || c === 404 || c === 410; });
    setCell_('Published', p._row, 'last_checked', new Date());
    setCell_('Published', p._row, 'issues', broken.length ? 'broken links: ' + broken.join(' ') : '');
    if (broken.length) log_('Maintenance', 'WARN', 'Broken links in ' + p.title, { broken: broken });
  });
  // Blogger pageviews (official API)
  try {
    var pv = bloggerApi_('get', '/pageviews', null, 'range=7DAYS&range=30DAYS&range=all');
    (pv.counts || []).forEach(function (c) { dash_('Pageviews ' + c.timeRange, c.count); });
  } catch (e) { log_('Monitor', 'WARN', 'Pageviews unavailable', { error: String(e) }); }
  dash_('Last monitor run', new Date());
  log_('Monitor', 'INFO', 'Monitor run complete', checks);
}

/** Search Console (after the property is verified in the owner's account). */
function runSearchConsole() {
  var site = cfg_('gsc_site', BF.BLOG_URL + '/');
  var end = new Date(), start = new Date(end.getTime() - 28 * 864e5);
  var fmt = function (d) { return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd'); };
  var q = function (dims) {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(site) + '/searchAnalytics/query', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: JSON.stringify({ startDate: fmt(start), endDate: fmt(end), dimensions: dims, rowLimit: 10 }) });
    if (r.getResponseCode() !== 200) throw new Error('GSC ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
    return JSON.parse(r.getContentText()).rows || [];
  };
  try {
    var tot = q([]);
    var t = tot[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    dash_('GSC clicks (28d)', t.clicks); dash_('GSC impressions (28d)', t.impressions); dash_('GSC CTR (28d)', Math.round(t.ctr * 1000) / 10 + '%'); dash_('GSC avg position (28d)', Math.round(t.position * 10) / 10);
    dash_('Top queries (28d)', q(['query']).map(function (r) { return r.keys[0] + ' (' + r.clicks + ')'; }).join('; '));
    dash_('Top countries (28d)', q(['country']).map(function (r) { return r.keys[0].toUpperCase() + ' (' + r.clicks + ')'; }).join('; '));
    dash_('Top pages (28d)', q(['page']).map(function (r) { return r.keys[0].replace(BF.BLOG_URL, '') + ' (' + r.clicks + ')'; }).join('; '));
    dash_('Devices (28d)', q(['device']).map(function (r) { return r.keys[0] + ' (' + r.clicks + ')'; }).join('; '));
    log_('SEO', 'INFO', 'Search Console synced');
  } catch (e) { dash_('Search Console', 'Not available yet: ' + String(e).slice(0, 120)); }
}

/** Agent 12 — flag articles for refresh (older than 90 days, or with issues). */
function runRefreshScan() {
  var now = Date.now(), flagged = [];
  rows_('Published').forEach(function (p) {
    if (p.status !== 'live') return;
    var age = (now - new Date(p.last_updated || p.published).getTime()) / 864e5;
    if (age > 90 || (p.issues && String(p.issues).length)) flagged.push(p.title + (p.issues ? ' — ' + p.issues : ' — ' + Math.round(age) + ' days old'));
  });
  dash_('Articles needing refresh', flagged.length ? flagged.join(' | ') : 'none');
}

/** Agent 13 — AdSense readiness checklist (real checks where possible; never fabricates). */
function runAdsenseReadiness() {
  var pages = ['/p/about.html', '/p/contact.html', '/p/privacy-policy.html', '/p/terms.html', '/p/disclaimer.html', '/p/cookie-policy.html'];
  var missing = pages.filter(function (p) { return head_(BF.BLOG_URL + p) !== 200; });
  var live = rows_('Published').filter(function (r) { return r.status === 'live'; }).length;
  var items = [
    ['Required pages present', missing.length ? 'NO (' + missing.join(', ') + ')' : 'YES'],
    ['Original articles live', live + ' (target: 20-30 before applying)'],
    ['Site public & indexable', head_(BF.BLOG_URL + '/') === 200 ? 'YES' : 'NO'],
    ['Privacy policy mentions AdSense cookies', 'YES (template)'],
    ['EU consent notice', 'Blogger default notice enabled (verify display in EU)'],
    ['Search Console verified', String(cfg_('gsc_verified', 'unknown'))],
    ['Minimum age of site', 'Google reviews new sites; many approvals take 2-4+ weeks of consistent publishing'],
    ['Traffic', 'Genuine organic traffic recommended before applying; no bought traffic']
  ];
  dash_('AdSense readiness', items.map(function (i) { return i[0] + ': ' + i[1]; }).join(' | '));
  return items;
}

function buildReport_(type) {
  var live = rows_('Published').filter(function (r) { return r.status === 'live'; }).length;
  var q = rows_('Queue'), counts = {};
  q.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });
  var errs = rows_('Log').filter(function (r) { return r.level === 'ERROR' && (Date.now() - new Date(r.time).getTime()) < (type === 'weekly' ? 7 : 1) * 864e5; });
  var dash = {}; rows_('Dashboard').forEach(function (r) { dash[r.metric] = r.value; });
  var lines = ['# ByteFront ' + type + ' report — ' + today_(), '', 'Live articles: ' + live, 'Queue: ' + JSON.stringify(counts), 'Website health: ' + (dash['Website health'] || 'n/a'), 'Pageviews 7d/30d/all: ' + [dash['Pageviews 7DAYS'], dash['Pageviews 30DAYS'], dash['Pageviews all']].join(' / '), 'GSC clicks/impressions (28d): ' + (dash['GSC clicks (28d)'] || 'n/a') + ' / ' + (dash['GSC impressions (28d)'] || 'n/a'), 'Top queries: ' + (dash['Top queries (28d)'] || 'n/a'), 'Gemini calls today: ' + countToday_('Gemini', 'call'), 'Errors: ' + errs.length + (errs.length ? ' — ' + errs.slice(0, 5).map(function (e) { return e.message; }).join('; ') : ''), 'Pending approvals: ' + rows_('Approvals').filter(function (a) { return !a.decided; }).length, 'Refresh needed: ' + (dash['Articles needing refresh'] || 'n/a'), 'AdSense readiness: ' + (dash['AdSense readiness'] || 'n/a')];
  var rep = lines.join('\n');
  appendObj_('Reports', { date: new Date(), type: type, report: rep });
  var to = cfg_('report_email', '');
  if (to) try { MailApp.sendEmail(to, 'ByteFront ' + type + ' report ' + today_(), rep); } catch (e) {}
  return rep;
}


/** Health check, every tick. Writes a plain status line to the Dashboard and a row to the Alerts sheet when something needs attention.
 *  No email is sent: the script has no mail permission, and adding one needs the owner to approve a new consent screen. */
function runHealth() {
  var now = Date.now(), H = 3600000, issues = [];
  var logs = rows_('Log').filter(function (r) { return r.time && now - new Date(r.time).getTime() < 24 * H; });
  var errs = logs.filter(function (r) { return r.level === 'ERROR'; });
  if (errs.length >= 3) issues.push(errs.length + ' errors in 24h (latest: ' + String(errs[errs.length - 1].agent) + ' - ' + String(errs[errs.length - 1].message).slice(0, 80) + ')');
  var pub = rows_('Log').filter(function (r) { return r.agent === 'Publisher' && /^posted /.test(String(r.message)); });
  var last = pub.length ? new Date(pub[pub.length - 1].time).getTime() : 0;
  var hrs = last ? Math.round((now - last) / H) : -1;
  dash_('Last successful publish', last ? new Date(last) : 'never');
  if (!cfg_('paused', false) && (hrs < 0 || hrs > 40)) issues.push('no article published for ' + (hrs < 0 ? 'ever' : hrs + ' hours'));
  var q = rows_('Queue'), stuck = q.filter(function (r) { return /^(writing|checking|publishing)$/.test(r.status) && r.updated && now - new Date(r.updated).getTime() > 3 * H; }).length;
  if (stuck) issues.push(stuck + ' queue item(s) stuck mid-stage for over 3 hours');
  var cand = q.filter(function (r) { return r.status === 'candidate'; }).length;
  if (!cand) issues.push('no candidate topics in the queue');
  var quota = logs.filter(function (r) { return /quota|429|RESOURCE_EXHAUSTED/i.test(String(r.message) + String(r.details)) && r.agent !== 'Images'; }).length;
  if (quota >= 5) issues.push('free API quota hit ' + quota + ' times in 24h (engine waits for reset; no paid fallback)');
  var status = issues.length ? 'ATTENTION: ' + issues.join(' | ') : 'OK';
  var prev = PropertiesService.getScriptProperties().getProperty('HEALTH_LAST') || '';
  dash_('Automation health', status);
  if (issues.length && status !== prev) { sheet_('Alerts').appendRow([new Date(), issues.length, issues.join(' | ')]); log_('Health', 'WARN', 'Health check needs attention', issues); }
  if (!issues.length && prev && prev !== 'OK') log_('Health', 'INFO', 'Health back to OK');
  PropertiesService.getScriptProperties().setProperty('HEALTH_LAST', status);
  return status;
}

/** Daily index check with the Search Console URL Inspection API (read-only). Inspects up to 25 URLs per run, oldest-checked first, and records Google's verdict. */
function runIndexCheck() {
  var site = cfg_('gsc_site', BF.BLOG_URL + '/') || BF.BLOG_URL + '/';
  var urls = [BF.BLOG_URL + '/'];
  ['/sitemap.xml', '/sitemap-pages.xml'].forEach(function (p) {
    try { var x = UrlFetchApp.fetch(BF.BLOG_URL + p, { muteHttpExceptions: true }).getContentText(); (x.match(/<loc>([^<]+)<\/loc>/g) || []).forEach(function (l) { var u = l.replace(/<\/?loc>/g, ''); if (!/sitemap\.xml/.test(u) && urls.indexOf(u) < 0) urls.push(u); }); } catch (e) {}
  });
  var sh = sheet_('Indexing'), data = sh.getDataRange().getValues(), rowOf = {};
  for (var i = 1; i < data.length; i++) rowOf[data[i][0]] = { row: i + 1, checked: data[i][4] ? new Date(data[i][4]).getTime() : 0 };
  urls.sort(function (a, b) { return ((rowOf[a] || {}).checked || 0) - ((rowOf[b] || {}).checked || 0); });
  var done = 0, indexed = 0, err = '';
  urls.slice(0, 25).forEach(function (u) {
    if (err) return;
    var r = UrlFetchApp.fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: JSON.stringify({ inspectionUrl: u, siteUrl: site }) });
    if (r.getResponseCode() !== 200) { err = 'URL Inspection ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200); return; }
    var s = (JSON.parse(r.getContentText()).inspectionResult || {}).indexStatusResult || {};
    var vals = [u, s.verdict || '', s.coverageState || '', s.lastCrawlTime || '', new Date()];
    if (rowOf[u]) sh.getRange(rowOf[u].row, 1, 1, 5).setValues([vals]); else sh.appendRow(vals);
    done++; Utilities.sleep(300);
  });
  var all = sh.getDataRange().getValues().slice(1);
  indexed = all.filter(function (r) { return r[1] === 'PASS'; }).length;
  dash_('Indexed pages (URL Inspection)', indexed + ' of ' + all.length + ' checked URLs');
  log_('SEO', err ? 'ERROR' : 'INFO', 'Index check', { inspected: done, indexed: indexed, known: all.length, error: err });
  if (err) throw new Error(err);
  return indexed + '/' + all.length;
}

// ===== Manager.gs =====
/** Agent 1 — Master Website Manager: orchestration, schedules, controls, reports */

function stopped_() {
  if (cfg_('emergency_stop', false)) { console.log('EMERGENCY STOP active'); return true; }
  if (cfg_('paused', false)) { console.log('Automation paused'); return true; }
  return false;
}

/** Hourly tick — runs the pipeline stages in order with limited retries and error isolation. */
function tick() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    if (cfg_('emergency_stop', false)) return;
    var tickStart = Date.now();
    // recover items left mid-stage by a timed-out run
    var back = { writing: 'candidate', checking: 'drafted', publishing: 'verified' };
    rows_('Queue').forEach(function (r) { if (back[r.status] && (!r.updated || Date.now() - new Date(r.updated).getTime() > 20 * 60000)) setCell_('Queue', r._row, 'status', back[r.status]); });
    var hour = Number(Utilities.formatDate(new Date(), 'Asia/Karachi', 'H'));
    var stages = [];
    if (!cfg_('paused', false)) {
      stages.push(['Approvals', runApprovals]);
      stages.push(['Research', runResearch]);                               // every hour: catch new announcements quickly
      if (hour === 3) stages.push(['Keywords', runKeywords]);              // daily
      stages.push(['Writer', runWriter]);                                   // capped per day
      stages.push(['FactCheck', runFactCheck]);
      stages.push(['Publisher', runPublish]);
    }
    if (hour % 4 === 0) stages.push(['Monitor', runMonitor]);              // 6x/day
    if (hour === 5) { stages.push(['SEO', runSearchConsole]); stages.push(['Maintenance', runRefreshScan]); stages.push(['AdSense', runAdsenseReadiness]); }
    if (hour % 3 === 1) stages.push(['Photos', addMissingPhotosRecent]);   // retry photos for posts published without one (photo API was rate-limited)
    stages.push(['Sync', syncPublished]);
    if (hour === 6) stages.push(['Indexing', runIndexCheck]);             // daily, read-only URL Inspection API
    stages.push(['Health', runHealth]);
    stages.forEach(function (s) {
      if (Date.now() - tickStart > 200000 && /Writer|FactCheck|Publisher|Research|Keywords|SEO|Maintenance/.test(s[0])) return;   // stay inside the 6-minute limit; the rest runs next hour
      for (var attempt = 1; attempt <= (s[0] === 'Writer' ? 1 : 2); attempt++) {
        try { s[1](); break; } catch (e) { log_(s[0], 'ERROR', 'Stage failed (attempt ' + attempt + ')', { error: String(e) }); if (/quota|cap reached|429/i.test(String(e))) break; Utilities.sleep(2000); }
      }
    });
    dash_('Last tick', new Date());
    dash_('Automation status', cfg_('paused', false) ? 'PAUSED' : 'RUNNING (' + (cfg_('auto_publish', false) ? 'auto-publish' : 'draft-first') + ')');
  } finally { lock.releaseLock(); }
}

function dailyReport() { buildReport_('daily'); }
function weeklyReport() { buildReport_('weekly'); runBackup(); }

/** One-time setup: create sheets, triggers, and verify Blogger access. Run this from the editor once. */
function setup() {
  ensureSheets();
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('dailyReport').timeBased().atHour(7).everyDays(1).inTimezone('Asia/Karachi').create();
  ScriptApp.newTrigger('weeklyReport').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).inTimezone('Asia/Karachi').create();
  var blog = bloggerApi_('get', '', null, '');
  log_('Manager', 'INFO', 'Setup complete — connected to blog: ' + blog.name + ' (' + blog.url + ')');
  dash_('Blog', blog.url); dash_('Gemini key set', geminiKey_() ? 'YES' : 'NO — add GEMINI_API_KEY in Project Settings > Script Properties');
  syncPublished(); runMonitor(); runAdsenseReadiness();
}

/** Spreadsheet menu for manual control */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('ByteFront')
    .addItem('▶ Run full cycle now', 'tick')
    .addItem('Research topics now', 'runResearch')
    .addItem('Write next article now', 'runWriter')
    .addItem('Fact-check next draft', 'runFactCheck')
    .addItem('Publish next verified', 'runPublish')
    .addSeparator()
    .addItem('⏸ Pause automation', 'pauseAutomation')
    .addItem('▶ Resume automation', 'resumeAutomation')
    .addItem('🛑 EMERGENCY STOP', 'emergencyStop')
    .addSeparator()
    .addItem('Sync with Blogger', 'syncPublished')
    .addItem('Run monitor', 'runMonitor')
    .addItem('Search Console sync', 'runSearchConsole')
    .addItem('AdSense readiness', 'runAdsenseReadiness')
    .addItem('Daily report', 'dailyReport')
    .addItem('Backup now', 'runBackup')
    .addSeparator()
    .addItem('⚙ Setup / reinstall triggers', 'setup')
    .addToUi();
}
function setCfg_(k, v) { var sh = sheet_('Config'), d = sh.getDataRange().getValues(); for (var i = 1; i < d.length; i++) if (d[i][0] === k) { sh.getRange(i + 1, 2).setValue(v); return; } sh.appendRow([k, v, '']); }
function pauseAutomation() { setCfg_('paused', 'true'); log_('Manager', 'INFO', 'Paused by user'); dash_('Automation status', 'PAUSED'); }
function resumeAutomation() { setCfg_('paused', 'false'); setCfg_('emergency_stop', 'false'); log_('Manager', 'INFO', 'Resumed by user'); dash_('Automation status', 'RUNNING'); }
function emergencyStop() { setCfg_('emergency_stop', 'true'); setCfg_('paused', 'true'); log_('Manager', 'WARN', 'EMERGENCY STOP by user'); dash_('Automation status', 'EMERGENCY STOP'); }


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
