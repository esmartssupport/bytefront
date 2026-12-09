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
  Approvals: ['queue_id', 'title', 'reason', 'post_url', 'decision (approve/reject)', 'decided']
};

function sheet_(name) {
  var ss = SpreadsheetApp.getActive();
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
  var def = SpreadsheetApp.getActive().getSheetByName('Sheet1');
  if (def && SpreadsheetApp.getActive().getSheets().length > 1) SpreadsheetApp.getActive().deleteSheet(def);
}

function log_(agent, level, message, details) {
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

function countToday_(agent, needle) {
  var t = today_();
  return rows_('Log').filter(function (r) {
    return r.agent === agent && Utilities.formatDate(new Date(r.time), 'Asia/Karachi', 'yyyy-MM-dd') === t && String(r.message).indexOf(needle) === 0;
  }).length;
}

/** Drive folder for drafts/backups (created in the owner's Drive, private) */
function folder_() {
  var name = 'ByteFront Engine Data';
  var it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}
function saveFile_(name, content) {
  var f = folder_();
  var ex = f.getFilesByName(name);
  while (ex.hasNext()) ex.next().setTrashed(true);
  return f.createFile(name, content, MimeType.PLAIN_TEXT).getId();
}
function readFile_(id) { return DriveApp.getFileById(id).getBlob().getDataAsString(); }
