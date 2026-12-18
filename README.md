# Portfolio template

![Portfolio by Alessio Lavigna](preview/portfolio-v2.jpg)

A minimal portfolio for visual designers: projects on a cylindrical WebGL carousel, a project page that opens with a circle from the click, an ink bleed cursor, an ink bleed intro, a full-screen mobile menu, an About page and legal pages. Plain HTML, CSS and JavaScript — no frameworks, no libraries, no build step.

## Pages

- `index.html` — intro (once per session), carousel, project overlay
- `project.html` — the same project view as a standalone page (`project.html?id=3`)
- `about.html` — same layout as a project page, with one image
- `privacy.html`, `impressum.html` — legal pages with placeholders to fill in

## Make it yours

1. **Name and contacts:** search for `Your Name`, `hello@example.com`, `City, Country` and the social links (`linkedin.com`, `instagram.com`) and replace them.
2. **Projects:** edit `content.js` — one entry per project: `id`, `title`, `label` (shown under the text, e.g. "Poster design") and `text` (two paragraphs).
3. **Images:** in `assets/images/`, for each project id: `<id>-mockup.webp` (the photo shown on the carousel, portrait, about 640×960) and `<id>-poster.webp` (the flat artwork, about 565×800). Replace `about.webp` with your portrait.
4. **Legal pages:** fill in `privacy.html` and `impressum.html` for your country.
5. **Preview:** run `python3 -m http.server` in this folder and open http://localhost:8000. Add `?intro` to replay the intro.

Optional: `python3 tools/build-php.py` writes a PHP version to `build/` (shared header/footer, minified files, `.htaccess`, `sitemap.xml`). Set your domain in the script first.

## Font

The default font is **TeX Gyre Heros**, an open-source Helvetica clone, included in `fonts/` with its licence (GUST Font License, free to use and embed on the web). No commercial font is used or shipped.

## Credit

MIT licensed. The template was made by **Alessio Lavigna** — please keep the Credits line in the legal pages (Privacy and Impressum), with the direct link to https://alessiolavigna.com.
