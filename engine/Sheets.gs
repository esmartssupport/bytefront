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
