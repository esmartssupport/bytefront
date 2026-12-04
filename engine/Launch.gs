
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
