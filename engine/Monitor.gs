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
