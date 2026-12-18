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
