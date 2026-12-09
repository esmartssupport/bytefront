# ByteFront — Launch & Verification Report (2026-12-09)

Live site: **https://bytefront.blogspot.com** (public, HTTPS, Blogger free hosting)
Publisher: eSmarts Solution · Contact: esmarts.support@gmail.com · Author byline: "ByteFront Editorial" (no invented humans)

## 1. What is live (verified in browser today)

| Item | Status | Evidence |
|---|---|---|
| Custom Blogger XML theme (v2, responsive, light/dark) | Live | Homepage, label pages, article pages render; dark-mode toggle works |
| Mobile | Fixed today | Blogger was serving its **stock mobile template** on phones (`?m=1`). Switched Theme → Mobile settings → *Desktop*; `?m=1` now serves the ByteFront theme |
| 12 info/policy pages | Live | About, Authors, Contact, Privacy, Terms, Disclaimer, Editorial, Fact-checking, Corrections, AI transparency, Affiliate, Cookie — all linked in footer |
| Articles | 6 live | All with **real, credited Pexels photos** (replaced the templated graphics per Hina's request) |
| Article features | Live | Breadcrumbs, category pill, reading time, published/updated, hero + photo credit chip, TOC, progress bar, answer box, takeaways, FAQ, sources, share, author box, prev/next, related, ad slots |
| Structured data | Valid | Rich Results Test on an article: Articles (2 valid: JSON-LD + microdata), Breadcrumbs (1 valid); FAQPage emitted client-side |
| Search description meta | On | Blogger setting enabled + site description set |
| Favicon | Set | 64px brand mark uploaded (Blogger rejected .ico; PNG accepted) |
| HTTPS redirect | On | Blogger setting |
| WebP serving | On | Blogger setting |
| Google Search Console | Verified | Property `https://bytefront.blogspot.com/` auto-verified; `sitemap.xml` (6 URLs) and `sitemap-pages.xml` (12 URLs) submitted — status *Success* |
| Bing Webmaster Tools | Added | Signed in with Google (esmarts.support), imported from GSC, both sitemaps submitted (Processing) |
| GitHub backup | Updated | github.com/esmartssupport/bytefront — `engine/` (v1.1), `src/bytefront.xml` (synced to live), brand assets, articles JSON, docs |

## 2. Performance report (PageSpeed Insights, mobile, after the mobile-template fix)

- Performance **73** · Accessibility **91** · Best Practices **100** · SEO **100**
- Lab metrics: TBT 0 ms · CLS 0.074 · Speed Index 2.3 s · LCP 8.5 s (lead hero photo loaded after the Blogger feed JSONP)
- Desktop earlier run (stock mobile template was not involved): Performance 98 / BP 100 / SEO 100

Fixes applied today after the audit (take effect on the next run): `lang="en"` on `<html>`, free-badge and pill contrast, `fetchpriority="high"` + no lazy-load on the lead image, Pexels thumbnails requested at 800/1200/240 px instead of 1600 px (≈6 MB saved on the homepage), card links get `aria-label`.

Remaining known gaps: LCP depends on the client-side feed (inherent to a dynamic Blogger homepage); Blogger's own cookie-notice bar fails contrast (not editable); render-blocking Blogger CSS/JS (platform).

## 3. Automation test report (Apps Script "ByteFront Engine" v1.1)

| Component | Test | Result |
|---|---|---|
| OAuth + Blogger API v3 | `setup()` | Connected to blog ByteFront (standard GCP project `bytefront-engine`, Blogger API enabled) |
| Launch publishing | `importLaunchArticles()` | 6 posts created via API |
| Image agent (new) | `replaceLaunchImages()` | 6 posts patched with credited Pexels photos; `Published.photo_id` recorded |
| Hourly `tick()` trigger | Installed | Runs research → keywords → writer → fact-check → publish (draft-first) → monitor; daily/weekly reports |
| Gemini writer / fact-checker | **Not yet testable** | Needs `GEMINI_API_KEY` (free, aistudio.google.com) in Script Properties — Hina must paste it |
| Pexels picker | Ready | Uses `PEXELS_API_KEY` if present; falls back to Openverse (no key, CC0/CC-BY) then to the branded template |
| Controls | Config sheet | `paused`, `emergency_stop`, `auto_publish` (false = draft-first), `max_articles_per_day`, caps on Gemini calls |
| Backups | `runBackup()` weekly | JSON export of posts + pages to Drive folder "ByteFront Engine Data" |

Honest status: the pipeline is deployed and scheduled, but **no AI-written article has run end-to-end yet** because the Gemini key has not been added. Everything else (publishing, images, monitoring, backups, reports) is exercised.

## 4. AdSense readiness (checklist, not a guarantee)

Done: original content, 12 policy/about/contact pages, clear navigation, HTTPS, mobile theme, no fake authors/stats, privacy + cookie + AI-transparency policies, real photo licensing with credits, ad slots reserved in the layout, no auto-generated spam.
Still needed before applying: **20–30 articles** (6 now; the engine produces 1–2/day once the Gemini key is set, draft-first), a few weeks of real traffic, Blogger "Earnings" tab eligibility (Blogger unlocks it when the blog qualifies), and Hina's identity/payment/tax details at application time.

## 5. Cost report

Total spend: **$0**. Blogger hosting, blogspot subdomain, Apps Script, Google Sheets/Drive, Search Console, Bing WMT, GitHub (public repo), jsDelivr, Pexels/Openverse photos, Gemini free tier — all free tiers within limits. No paid APIs, domains, plugins or ads were activated.

## 6. Remaining manual approvals / inputs (Hina)

1. `GEMINI_API_KEY` → Apps Script → Project Settings → Script Properties (free key from aistudio.google.com).
2. `PEXELS_API_KEY` (free, pexels.com/api) → same place — gives the best photo matches; Openverse works without it.
3. GA4 property (optional) → paste Measurement ID in Blogger Settings → Basic.
4. Review Blogger drafts the engine creates (draft-first) or flip `auto_publish` to `true` in the Config sheet once satisfied.
5. AdSense application later (identity, payment, tax).

## 7. Image policy (Agent 6, updated 2026-12-09)

Every article's featured image is a real photograph from a license-safe free source (Pexels License, or CC0/CC-BY via Openverse), credited to the photographer under the hero. The theme applies only a light brand treatment (rounded hero, soft bottom gradient, category chip, subtle saturation) — photos are never altered to misrepresent events or products. Templated graphics remain only as a last-resort fallback.
