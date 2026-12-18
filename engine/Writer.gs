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
