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
