# SEO, AI search and security readiness

**Release:** ZeroAngler v1.3.8  
**Website:** https://jcsorillo.github.io/ZeroAngler/

## Implemented in this release

- Descriptive page title and concise search description.
- Canonical URL and index/follow directives.
- Open Graph and Twitter large-image metadata with the full logo preview.
- WebApplication JSON-LD describing the actual app and its limitations.
- A short server-delivered HTML introduction so crawlers have useful context before the JavaScript application starts.
- robots.txt, an XML sitemap and an informational llms.txt, copied into the production dist/ build.
- Security disclosure guidance and a documented production security checklist.
- Existing community RLS and private media policies documented as security boundaries.

## AI search visibility

llms.txt is an emerging convention, not a recognized ranking signal or a guarantee that ChatGPT, Gemini, Perplexity or another system will cite the app. The canonical metadata, structured data, crawlable summary and sitemap provide more established discovery signals. Search systems decide independently whether to crawl, index or cite the site.

The app is a JavaScript-driven single-page application. Search engines that render JavaScript may understand more of its interface than crawlers that only read initial HTML. Future SEO work should add genuine, crawlable public pages for the fishing forecast methodology, modeled tides, safety guidance, privacy and app features. Do not generate thin keyword pages or expose private user content.

## Security review notes

- The browser-visible Supabase publishable key is expected to be public. It is safe only while database and Storage policies enforce least privilege.
- The checked-in community migration enables RLS on profiles, posts, comments, reports and moderation logs, and creates a private media bucket. This source review does not verify the deployed project's live policy state.
- Admin role checks use server-managed app_metadata. Never replace them with client-editable metadata.
- The community currently relies on human moderation. Do not describe it as automatic AI image moderation.
- GitHub Pages cannot enforce arbitrary response headers from repository files. Configure and verify headers through a compatible CDN/host if stronger CSP and transport/header controls are required.
- No private saved spots, trip records, community pending content or account information are included in the sitemap or AI context file.

## Manual launch checklist

- [ ] Confirm https://jcsorillo.github.io/ZeroAngler/robots.txt and /sitemap.xml return HTTP 200.
- [ ] Submit the sitemap in Google Search Console and Bing Webmaster Tools.
- [ ] Verify canonical URL and social preview using external URL inspection tools.
- [ ] Validate JSON-LD with Google's Rich Results Test or Schema Markup Validator.
- [ ] Check page indexing and mobile usability after crawlers revisit the site.
- [ ] Test all Supabase RLS policies and private media permissions against the live project.
- [ ] Enable Supabase email confirmation, CAPTCHA and Auth rate limits.
- [ ] Verify that no service-role key or other secret appears in the built JavaScript.
- [ ] If using a CDN, configure and verify CSP, HSTS, frame, MIME-sniffing and permissions headers.
- [ ] Review accessibility, mobile performance and Core Web Vitals using real devices and PageSpeed Insights.

## Important

This release prepares discovery metadata and documents security controls. It does not guarantee search ranking, AI citations, full compliance or a completed penetration test.
