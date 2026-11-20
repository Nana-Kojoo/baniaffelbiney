# Bani-Affel Biney & Partners — Website

Static website for Bani-Affel Biney & Partners, Barristers & Solicitors, Accra.
A small dependency-free Node script generates plain HTML pages. The site is hosted on **Netlify**, which runs the build on each deploy.

## Pages

| URL | Page |
| --- | --- |
| `/` | Home |
| `/the-firm/` | Firm profile, approach, backgrounds, partners, affiliations |
| `/practice-areas/` + 8 detail pages | Practice areas |
| `/our-lawyers/` + one profile page per person | Partners, associates, pupils and interns, administration |
| `/insights/` + one page per article | Insights: legal guides written for the firm |
| `/careers/` | Working at the firm, current vacancies, application form with CV upload |
| `/careers/thank-you/` | Shown after an application is sent without JavaScript (not indexed) |
| `/contact/` | Enquiry form, office details, map |
| `/contact/thank-you/` | Shown after an enquiry is sent without JavaScript (not indexed) |
| `/privacy-policy/`, `/legal-notice/` | Legal pages (Data Protection Act, 2012 (Act 843); terms of use; photo credits) |
| `/404.html` | Not-found page |

## Project layout

```
src/
  config.mjs              Firm details, site URL, enquiry-form delivery
  data/practice-areas.mjs Practice area content
  data/lawyers.mjs        Lawyer profiles
  data/insights.mjs       Insights articles
  data/careers.mjs        Job vacancies and application-form options
  data/photos.mjs         Photo registry and credits
  build.mjs               Page templates + generator (also writes _headers, sitemap, robots.txt)
  static/                 CSS, JS, fonts, images, icons, .htaccess (copied as-is)
scripts/serve.mjs         Local preview server (imitates Netlify Forms and the security headers)
netlify.toml              Netlify build settings
public/                   GENERATED — do not edit; not committed (Netlify builds it)
```

## Working on it

Requires Node.js 18 or newer. There is nothing to install.

```bash
npm run build     # regenerate public/
npm run serve     # preview at http://localhost:8080
npm start         # build + serve
```

To edit content, change the files in `src/data/` or `src/config.mjs`, then rebuild. Never edit files in `public/`: the next build overwrites them.
The build stops with an error if the data is inconsistent (an unknown practice area, a missing photo, a duplicate slug).

The preview server also:
- accepts enquiry-form submissions and prints them in the terminal (nothing is sent anywhere);
- applies the same security headers as production, and prints any Content-Security-Policy violation. If you add a script, stylesheet, font, image host or embed and see `CSP VIOLATION`, allow it in `securityHeaders()` in `src/build.mjs`.

## Insights

Vacancies live in `src/data/careers.mjs`; the comments at the top of that file explain the format. With no vacancies listed, the careers page invites speculative applications. A vacancy with a past closing date is left off automatically at the next build, so rebuild (or redeploy) after a closing date passes.

Articles live in `src/data/insights.mjs`; the comments at the top of that file explain the format. Each article is linked to a practice area, which sets its photo, its category and the lawyers shown beside it, and it is listed on that practice area's page.

Adding an article puts it on the Insights page, the home page (the latest three), its practice area page and the sitemap automatically. If every article is removed, the Insights section and its menu link disappear.

The three current articles were drafted for the firm. A partner must review each one, then put their name in `reviewedBy`; until then the build lists it under "Before launch". Do not add press coverage unless it is real and can be linked to.

## Deploying to Netlify

1. Push this repository to GitHub, then in Netlify choose **Add new site → Import an existing project**. `netlify.toml` already sets the build command (`npm run build`) and the publish directory (`public`).
2. **Enquiry emails:** in Netlify, go to **Site configuration → Forms → Form notifications → Add notification → Email notification**, choose the `enquiry` form, and enter the firm's address. Repeat for the `application` form (job applications from the careers page; uploaded CVs are attached to the submission in Netlify). Netlify detects the form automatically on the first deploy. Without this step, enquiries are stored in Netlify (**Forms** tab) but nobody is emailed.
3. **Domain:** add the custom domain under **Domain management** and make it the primary domain. Canonical URLs, social previews and `sitemap.xml` use Netlify's primary URL automatically. You only need `SITE.url` in `src/config.mjs` when building somewhere other than Netlify.
4. HTTPS is automatic on Netlify.

Other hosts also work: upload `public/` after `npm run build`. Apache/cPanel uses the generated `.htaccess` for the 404 page, caching and security headers. Switch the form to `formProvider: "endpoint"` (e.g. Formspree) there, because Netlify Forms only works on Netlify.

## Before launch — checklist

The build prints any of these that are still outstanding.

1. **Form notifications** in Netlify (deploy step 2).
2. **Email address:** optional. Set `FIRM.email` to display it in the header bar, footer and contact page.
3. **Lawyer portraits:** save each as `src/static/assets/img/team/<slug>.jpg` (`.webp` and `.png` also work), as a 4:5 portrait of about 1200×1500 px. Slugs: `jacob-dickson-bani`, `samuel-bedu-affel`, `yaw-biney-aggor`, `edna-sedem-abotsi`, `evelyn-rita-kpobi`, `jonathan-okine`, `jennifer-quansah`. Until then, a monogram is shown.
4. **Content review by the firm:**
   - The three Insights articles need partner review (see "Insights" above).
   - Jonathan Okine is titled "Associate" in the profile heading but "Senior Associate" in the profile text. The site uses **Senior Associate**; confirm which is correct.
   - The profile gives no institution for Jennifer Quansah's Bachelor of Management Studies and no education details for Samuel Bedu-Affel.
   - Practice-area descriptions and "Key legal frameworks" were written from the profile's list of practice areas. A partner should confirm the wording and the statutes cited.
   - Confirm the copy is consistent with the Legal Profession (Professional Conduct and Etiquette) Rules, 2020 (L.I. 2423).
   - Office hours (`FIRM.hours`) are hidden until they are provided.
   - Have the Privacy Policy and Legal Notice reviewed. The Privacy Policy names Netlify as host and form processor.
   - The "Get in Touch" band at the foot of most pages shows a faded photograph of the national coat of arms (on the wall of Cape Coast Castle), and page headers show Ghana's court buildings. Confirm the partners are comfortable with this and that it can't be read as suggesting an official connection. To remove the coat of arms, delete `image: "coat-of-arms"` from the home-page call to `ctaSection` in `src/build.mjs`.

## Brand assets

The logo was vectorised from the firm's letterhead. The monogram is traced from the letterhead artwork; the wordmark is rebuilt from Playfair Display, the typeface used on the letterhead.

| File | Use |
| --- | --- |
| `src/static/assets/img/logo.svg` | Sprite the website uses. It holds the compact header lockup (`#lockup`), the full letterhead lockup (`#lockup-full`) and the monogram (`#monogram`). Colour comes from CSS. |
| `src/static/assets/img/brand/bab-logo-black.svg`, `-white.svg` | Full logo for print, documents and social media. |
| `src/static/assets/img/brand/bab-monogram-black.svg` | Monogram alone. |
| `src/static/assets/img/brand/bab-logo.png` | Raster logo (used in search-engine structured data). |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `brand/icon-192.png`, `brand/icon-512.png` | Browser and home-screen icons. |

If the firm has the original vector artwork (AI, EPS, PDF or SVG) from its designer, replace the monogram path in these files with it for perfect fidelity.

## Assets and licences

- **Colours** follow the letterhead: black, white and the letterhead yellow (`#f2e283`). The colour variables are at the top of `site.css` (they keep their old names, e.g. `--navy` now holds the black and `--bronze` the yellow).
- **Fonts:** Playfair Display (headings, matching the letterhead) and Inter (text), self-hosted as Latin subsets (SIL Open Font License; licence files are in `src/static/assets/fonts/`). Nothing loads from Google Fonts.
- **Photos:** Ghana's courts (Supreme Court, Law Courts Complex, High Court at Wa), the Judicial Service sign, the Ghana School of Law, the coat of arms at Cape Coast Castle and other Accra landmarks. Most are from Wikimedia Commons under Creative Commons BY-SA licences, a few are from Unsplash. Each photo's photographer, source and licence are in `src/data/photos.mjs` and are listed on the Legal Notice page. CC BY-SA requires that credit, so keep it when changing photos. To use the firm's own photography, overwrite `src/static/assets/img/photos/<key>-800.webp` and `<key>-1600.webp`, keeping the names, and update the entry in `photos.mjs`.
- **Privacy:** the site sets no cookies and has no analytics. The Google Maps embed is the only third-party content. If you add analytics, update the Privacy Policy and the CSP.
