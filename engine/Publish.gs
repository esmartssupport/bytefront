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
  if (countToday_('Publisher', 'posted') >= cfg_('max_articles_per_day', 2)) return log_('Publisher', 'INFO', 'Daily publish cap reached');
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
