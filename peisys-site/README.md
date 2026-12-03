# PEISYS: landing page

A static, dependency-free site (one HTML file). No build step.

## Files
- `index.html`: the whole page (HTML, CSS and JS inline)
- `netlify.toml`: Netlify settings and security headers
- `404.html`, `robots.txt`, `favicon.svg`

## Deploy on Netlify
**Fastest:** open https://app.netlify.com/drop and drag this whole folder onto the page.

**From Git:** push this folder to a repository, then Netlify → *Add new site* → *Import an existing project*. Leave the build command empty and set the publish directory to `.`.

**From the CLI:**
```
npm i -g netlify-cli
netlify deploy --prod --dir=.
```

## Custom domain
Netlify → *Domain management* → *Add a domain* → follow the DNS instructions (point your domain's nameservers to Netlify, or add the CNAME/A records it shows). HTTPS is enabled automatically.

## Before going public
1. **Contact details:** in `index.html`, find `const CONFIG={email:"",linkedin:"",contactUrl:""};` and fill in real values. Buttons appear only for the fields you set.
2. **Domain-specific SEO:** once you have your domain, add inside `<head>`:
   `<link rel="canonical" href="https://YOUR-DOMAIN/">` and `<meta property="og:url" content="https://YOUR-DOMAIN/">`.
   Then create `sitemap.xml` listing `https://YOUR-DOMAIN/` and add `Sitemap: https://YOUR-DOMAIN/sitemap.xml` to `robots.txt`.
3. **Social preview image (optional):** add a 1200×630 `og-image.png` and a `<meta property="og:image" content="https://YOUR-DOMAIN/og-image.png">` tag.

The page only loads fonts from Google Fonts; the Content-Security-Policy in `netlify.toml` allows exactly that. If you add other external scripts or services, update the policy.
