# ByteFront — Future Custom Domain Migration Guide (do NOT execute without owner authorization)

Goal: move from `bytefront.blogspot.com` to e.g. `bytefront.com` with no avoidable SEO loss. Blogger handles most of it natively.

## 0. Before buying
- Check trademark/social availability for the exact domain; prefer `.com`.
- Buy at a registrar with free DNS (Cloudflare Registrar at-cost, or Namecheap/Porkbun). Do not buy hosting — Blogger stays the host.

## 1. Blogger configuration
Blogger → Settings → Publishing → **Custom domain** → enter `www.bytefront.com`. Blogger shows two CNAME records (one `www` → `ghs.google.com`, one verification CNAME with a unique name/target).

## 2. DNS records (at registrar/Cloudflare, proxy OFF / DNS-only)
| Type | Name | Value |
|---|---|---|
| CNAME | www | ghs.google.com |
| CNAME | (verification name shown by Blogger) | (verification target shown by Blogger) |
| A | @ | 216.239.32.21 |
| A | @ | 216.239.34.21 |
| A | @ | 216.239.36.21 |
| A | @ | 216.239.38.21 |
Wait for propagation (minutes to hours), then save in Blogger.

## 3. HTTPS and redirects
- Settings → **HTTPS availability: On**, then **HTTPS redirect: On** once the certificate is issued.
- Settings → Publishing → **Redirect domain** (naked `bytefront.com` → `www`).
- Blogger automatically 301-redirects every `bytefront.blogspot.com/...` URL to the same path on the custom domain (country-code blogspot variants included). Keep the Blogspot address — never delete the blog or change its Blogspot address.

## 4. Canonicals, sitemap, structured data
- Blogger emits canonical URLs for the new domain automatically (`all-head-content`).
- In the theme, replace hard-coded `https://bytefront.blogspot.com` (JSON-LD logo URL, header comment) with the new domain; `data:blog.homepageUrl` already follows the domain.
- Resubmit `https://www.bytefront.com/sitemap.xml` and `/sitemap-pages.xml` in Search Console.

## 5. Search Console & analytics continuity
- Add the new property (Domain property via DNS TXT, plus URL-prefix if desired) in Search Console; run **Change of Address** from the blogspot property to the new one.
- Add the new domain in Bing Webmaster Tools.
- GA4: add the new domain to the data stream's cross-domain / referral exclusion list; the Measurement ID stays the same.
- Engine: update `BF.BLOG_URL`, `gsc_site` in Config, and `image_base` if images move.

## 6. Internal links & content
- Internal links in posts are relative or label-based, so they survive. Run the engine's Monitor after migration to catch any absolute blogspot links in older posts and update them (the Blogger API `posts.update` path exists in `Publish.gs`).

## 7. AdSense
- AdSense → Sites → add the new domain and verify; keep the ads.txt setting (Blogger serves it). Ads continue during review.

## 8. Post-migration monitoring (first 4 weeks)
- Daily: Search Console coverage/redirect errors, impressions by property, broken links (engine Monitor).
- Weekly: compare clicks for the top 20 pages before/after; expect a temporary dip of days to a few weeks.
- Keep the Blogspot property in Search Console for at least 6 months.
