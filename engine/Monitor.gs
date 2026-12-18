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
