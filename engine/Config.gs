/**
 * ByteFront Engine — Config
 * Master Website Manager + 12 agent stages, running as a Google Apps Script bound to the
 * "ByteFront Control Center" Google Sheet. Everything here is free-tier and runs in the blog
 * owner's Google account; no tokens are stored anywhere except Script Properties (Gemini key).
 */
var BF = {
  BLOG_ID: '5060384989911128106',
  BLOG_URL: 'https://bytefront.blogspot.com',
  SITE_NAME: 'ByteFront',
  PUBLISHER: 'eSmarts Solution',
  AUTHOR: 'ByteFront Editorial',
  GEMINI_MODEL: 'gemini-2.5-flash',          // override in Config sheet if needed
  GEMINI_ENDPOINT: 'https://generativelanguage.googleapis.com/v1beta/models/',
  IMAGE_BASE: '',                             // e.g. https://cdn.jsdelivr.net/gh/esmartssolution07/bytefront@main/brand/featured/
  CATEGORIES: ['AI News','AI Tools','Free AI Tools','Tutorials','Comparisons','Reviews','Productivity','Emerging Tech','Cybersecurity','AI Automation','ChatGPT','Claude AI','Google Gemini','Apps & Software','Future Tech','Artificial Intelligence','Guides'],
  // Suggested content mix (percent) — adjust in Config sheet after real data arrives
  MIX: { 'Tutorials': 30, 'Guides': 25, 'AI News': 20, 'Comparisons': 15, 'Productivity': 10 },
  SENSITIVE: /\b(lawsuit|sued|court|election|politic|war|military|weapon|death|died|killed|suicide|abuse|harass|crypto(currency)? price|stock price|invest(ment)? advice|medical|diagnos|drug|casino|gambling|adult)\b/i
};

// Primary + reputable sources. Official blogs first (tier 1), publications second (tier 2).
var SOURCES = [
  { name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', tier: 1 },
  { name: 'Anthropic News', url: 'https://www.anthropic.com/rss.xml', tier: 1 },
  { name: 'Google Blog (AI)', url: 'https://blog.google/technology/ai/rss/', tier: 1 },
  { name: 'Google Keyword', url: 'https://blog.google/rss/', tier: 1 },
  { name: 'Microsoft AI Blog', url: 'https://blogs.microsoft.com/ai/feed/', tier: 1 },
  { name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', tier: 1 },
  { name: 'GitHub Blog', url: 'https://github.blog/feed/', tier: 1 },
  { name: 'The Verge AI', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', tier: 2 },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', tier: 2 },
  { name: 'Ars Technica AI', url: 'https://arstechnica.com/ai/feed/', tier: 2 },
  { name: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/', tier: 2 },
  { name: 'Google News: AI tools', url: 'https://news.google.com/rss/search?q=%22AI+tool%22+OR+%22AI+tools%22+when:2d&hl=en-US&gl=US&ceid=US:en', tier: 3 },
  { name: 'Google News: ChatGPT Claude Gemini', url: 'https://news.google.com/rss/search?q=ChatGPT+OR+Claude+OR+Gemini+when:2d&hl=en-US&gl=US&ceid=US:en', tier: 3 }
];

// Evergreen seed queries for keyword discovery (long-tail via Google Suggest, no fabricated volumes)
var SEEDS = ['how to use chatgpt', 'how to use claude ai', 'how to use gemini', 'best free ai tools', 'ai tools for', 'chatgpt vs', 'claude vs', 'ai automation for', 'how to automate', 'ai for students', 'ai for small business', 'notebooklm', 'ai agent', 'prompt engineering', 'ai image generator free', 'ai writing tool', 'ai note taking', 'ai email assistant', 'ai spreadsheet', 'ai cybersecurity'];

function cfg_(key, fallback) {
  var sh = SpreadsheetApp.getActive().getSheetByName('Config');
  if (!sh) return fallback;
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (String(data[i][0]).trim() === key) {
    var v = data[i][1];
    if (v === '' || v === null) return fallback;
    if (typeof fallback === 'boolean') return String(v).toLowerCase() === 'true';
    if (typeof fallback === 'number') return Number(v);
    return v;
  }
  return fallback;
}

var CONFIG_DEFAULTS = [
  ['key', 'value', 'description'],
  ['paused', 'false', 'Set true to pause all automation (research, writing, publishing). Monitoring continues.'],
  ['emergency_stop', 'false', 'Set true to stop EVERYTHING including monitoring until reset.'],
  ['auto_publish', 'false', 'false = draft-first (all articles saved as Blogger drafts for your approval). true = publish verified low-risk articles automatically.'],
  ['max_articles_per_day', '2', 'Daily cap on new drafts/publications (1-3 recommended).'],
  ['max_gemini_calls_per_day', '60', 'Safety cap under the free-tier quota.'],
  ['gemini_model', 'gemini-2.5-flash', 'Model used for drafting and fact-checking.'],
  ['research_items_per_run', '8', 'How many topic candidates to add to the queue per research run.'],
  ['min_words', '700', 'Minimum article length accepted by QA.'],
  ['image_base', '', 'Base URL for category featured images (jsDelivr/GitHub). Leave blank to publish without image.'],
  ['report_email', '', 'Optional: email address for daily/weekly reports.'],
  ['gsc_site', 'https://bytefront.blogspot.com/', 'Search Console property URL (after verification).']
];
