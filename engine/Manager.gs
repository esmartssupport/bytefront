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
