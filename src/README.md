# ByteFront — AI & Technology Magazine on Blogger

Live site: https://bytefront.blogspot.com  ·  Blog ID `5060384989911128106`  ·  Publisher: eSmarts Solution

Everything in this repository is free-tier and zero-cost. No secrets are committed; the only secret (a Gemini API key) lives in Apps Script Script Properties inside the owner's Google account.

## Layout
| Path | What it is |
|---|---|
| `theme/bytefront.xml` | Custom Blogger XML theme (production). Upload via Blogger → Theme → ⋮ → Restore. |
| `brand/make_assets.py` | Generates logo SVGs, favicon set, OG image, social graphics and the featured-image template (PIL + Inter). |
| `brand/out/` | Generated brand assets. |
| `brand/featured/` | Category featured images referenced by the engine (`image_base` in Config). |
| `content/pages.py` | The 12 site pages (About, Contact, Privacy, Terms, policies…). |
| `content/write_articles.py` | Launch articles (source-verified) as JSON. |
| `content/build_import.py` | Builds a Blogger-importable Atom file from pages/articles. |
| `engine/*.gs` | **ByteFront Engine** — Google Apps Script bound to the "ByteFront Control Center" Google Sheet. Agents 1–13 as scheduled stages. |
| `docs/` | Brand guidelines, SEO/AEO/GEO audit, growth strategy, editorial calendar, migration guide, reports. |

## Automation architecture (zero cost, persistent)
```
Google Sheet "ByteFront Control Center" (dashboard + queue + config + log)
   └── Apps Script "ByteFront Engine" (hourly trigger, owner's account)
        Research (RSS: OpenAI, Anthropic, Google, Microsoft, HF, GitHub, Verge, TechCrunch, Ars, MIT TR, Google News)
        → Keywords (Google Suggest long-tail, no fabricated volumes)
        → Writer (Gemini free tier, grounded on fetched source text, JSON schema)
        → Fact-check (second Gemini pass vs. sources + URL liveness + length + sensitivity)
        → Build (answer box, takeaways, FAQ, sources, internal links, featured image)
        → Publish (Blogger API v3, DRAFT-FIRST; auto_publish flag; human Approvals sheet)
        → Monitor (health, broken links, Blogger pageviews, Search Console)
        → Reports (daily/weekly, optional email) + weekly JSON backup to Drive
```
Controls (Config sheet or ByteFront menu): `paused`, `emergency_stop`, `auto_publish`, `max_articles_per_day`, `max_gemini_calls_per_day`.

## Theme conventions
Posts use these CSS hooks (the engine emits them automatically): `.bf-answer` (direct answer), `.bf-takeaways`, `.bf-faq` (details/summary → FAQPage JSON-LD generated client-side), `.bf-sources`. Labels drive homepage sections: AI News, AI Tools, Free AI Tools, Tutorials, Comparisons, Reviews, Productivity, Emerging Tech, Cybersecurity, AI Automation, ChatGPT, Claude AI, Google Gemini, Apps & Software, Future Tech, Guides, Editor's Picks; pricing badges from labels Free / Freemium / Paid.
