# ByteFront — SEO / AEO / GEO Implementation & Audit (launch baseline, 4 Dec 2026)

Status legend: ✅ implemented & verified on the live site · ⚙ implemented, verify after content/owner step · ⏳ pending owner action

## Technical SEO
| Item | Status | Notes |
|---|---|---|
| HTTPS | ✅ | Blogspot serves HTTPS by default. |
| Canonical URLs | ✅ | `b:include all-head-content` emits canonical + feeds. |
| XML sitemap | ✅ | Blogger auto-generates `/sitemap.xml` and `/sitemap-pages.xml`. |
| robots.txt | ✅ | Blogger default: allows crawling, disallows `/search`; sitemap referenced. Theme adds `noindex,follow` on search/archive pages to avoid duplicate thin pages. |
| Mobile-first / responsive | ✅ | Viewport meta, CSS grid, mobile drawer, scrollable chip bar. |
| Core Web Vitals | ⚙ | No jQuery/frameworks; ~1 CSS block inline, 1 JS block, 2 Google Fonts with `display=swap`, lazy images, `fetchpriority=high` on hero. Measure with PageSpeed Insights after first posts. |
| Image optimisation | ✅ | 1200×675 JPEG ≤80 KB templates; Blogger CDN resizing params used in feeds (`s640`). WebP serving can be enabled in Settings. |
| Internal linking | ✅ | Breadcrumbs, label chips, related articles by label, prev/next, footer topic links; engine inserts contextual links from Published sheet. |
| Broken link monitoring | ✅ | Engine Monitor checks outbound links on live posts (5/run). |
| Duplicate content | ✅ | Title fingerprint dedupe in engine; noindex on search/archive. |
| Search Console | ⏳ | Owner: Search Console → add property `https://bytefront.blogspot.com/` (Blogger blogs usually auto-verify for the owner account) → submit sitemap. Engine then pulls data daily. |
| Bing Webmaster Tools | ⏳ | Owner: import from Search Console. |
| GA4 | ⏳ | Owner: create GA4 property → paste Measurement ID in Blogger Settings → Basic. |

## On-page SEO
Title pattern `Post title | ByteFront`; home title includes category keywords; meta description from Blogger "Search description" (owner enables Settings → Meta tags → Enable search description once, then per-post field) with a theme fallback for the homepage. Focus keyword appears in title, description and first paragraph by writer rules. Headings H1 (title) → H2/H3 (question-based). Alt text required by the image step. Labels = topic clusters.

## Structured data (validated via Rich Results Test after first post)
Organization + WebSite (SearchAction) on homepage; BlogPosting / NewsArticle (when labelled AI News / Technology News) + BreadcrumbList on posts; FAQPage generated client-side from `.bf-faq` details; Person schema deliberately omitted (no individual authors — Organization author instead, truthful).

## AEO (Answer Engine Optimization)
Direct answer box (`.bf-answer`) in the first 2 sentences; question headings; definitions; numbered steps; comparison tables; FAQ with concise answers; takeaways list. No FAQ padding — writer adds only relevant questions.

## GEO (Generative Engine Optimization)
Consistent publisher entity (About, Authors, policies linked site-wide); sources block with live-checked URLs on every article; citation-friendly short paragraphs; clear definitions; dates visible (published/updated); transparent AI-use statement. No claims of guaranteed citation in ChatGPT/Gemini/Perplexity/Copilot.

## Off-page (ethical only)
Outreach to tools featured in articles (notify maintainers), community answers, Pinterest/LinkedIn distribution, no PBNs/paid links/automated backlinks.

## Known limitations
- Blogger API v3 cannot set the per-post "Search description" field; the engine places the description as the first paragraph (answer box). Owner may add search descriptions in the editor for key posts.
- FAQPage rich results are now limited by Google to authoritative government/health sites; FAQ markup is retained for AI engines and completeness.
