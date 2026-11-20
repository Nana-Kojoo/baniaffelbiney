/* Static site generator — no dependencies. Usage: `node src/build.mjs` (or `npm run build`).
   Reads src/config.mjs and src/data/*, copies src/static/, and writes the site to public/. */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { FIRM, SITE } from "./config.mjs";
import { PRACTICE_AREAS } from "./data/practice-areas.mjs";
import { LAWYERS } from "./data/lawyers.mjs";
import { PHOTOS } from "./data/photos.mjs";
import { INSIGHTS as INSIGHTS_RAW } from "./data/insights.mjs";
import { VACANCIES as VACANCIES_RAW, APPLICANT_TYPES } from "./data/careers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STATIC = path.join(ROOT, "src", "static");
const OUT = path.join(ROOT, "public");
const LEGAL_UPDATED = "9 November 2026";

/* ------------------------------------------------------------------ helpers */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const siteUrl = (SITE.url || process.env.URL || "").replace(/\/+$/, "");
const abs = (p) => (siteUrl ? `${siteUrl}/${p}` : "");
const getPractice = (slug) => PRACTICE_AREAS.find((p) => p.slug === slug);
const getLawyer = (slug) => LAWYERS.find((l) => l.slug === slug);
const lawyersFor = (slug) => LAWYERS.filter((l) => l.areas.includes(slug));
/* Qualified lawyers only (interns and staff are excluded from "N lawyers" figures). */
const QUALIFIED = LAWYERS.filter((l) => l.lawyer !== false);
const TEAM_GROUPS = [
  ["partners", "Partners"],
  ["counsel", "Of Counsel & Associates"],
  ["pupils", "Pupils & Legal Interns"],
  ["staff", "Administration"],
];
const num = (i) => String(i + 1).padStart(2, "0");
const firstName = (l) => l.name.split(" ")[0];
/* Firm logo, drawn from the shared SVG sprite (assets/img/logo.svg) so it is cached across pages
   and takes its colour from CSS (currentColor). */
const logo = (c, variant = "lockup", cls = "") =>
  `<svg class="brand__logo${cls ? " " + cls : ""}" viewBox="${variant === "lockup-full" ? "0 0 566 166" : "0 0 428.7 96"}" aria-hidden="true" focusable="false"><use href="${c.u("assets/img/logo.svg")}?v=${LOGO_V}#${variant}"></use></svg>`;
const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(FIRM.map.query)}&output=embed`;
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(FIRM.map.query)}`;
const PHONE = esc(FIRM.phone).replace(/ /g, "&nbsp;");
const fullAddress = `${FIRM.address.street}, ${FIRM.address.locality}, ${FIRM.address.city}, ${FIRM.address.country}`;

/* Which enquiry-form delivery is actually usable with the current config. */
function formProvider() {
  const p = SITE.formProvider || "netlify";
  if (p === "netlify") return "netlify";
  if (p === "endpoint" && SITE.formEndpoint) return "endpoint";
  if (FIRM.email) return "email";
  return "none";
}

/* Attributes that route a form to the configured provider. `name` is the Netlify form name,
   `thanks` the page shown after a no-JavaScript submission, `files` adds multipart encoding. */
function formWiring(c, { name, thanks, subject, files = false }) {
  const provider = formProvider();
  const enctype = files ? ' enctype="multipart/form-data"' : "";
  return {
    provider,
    endpoint: provider === "netlify" ? SITE.basePath : provider === "endpoint" ? SITE.formEndpoint : "",
    attrs: {
      netlify: `name="${name}" method="post" action="${c.u(thanks)}"${enctype} data-netlify="true" netlify-honeypot="company_website"`,
      endpoint: `method="post" action="${esc(SITE.formEndpoint)}"${enctype}`,
      email: `method="post" action="mailto:${esc(FIRM.email)}" enctype="text/plain"`,
      none: `method="post" action="${c.u(thanks.replace(/thank-you\/$/, ""))}"`,
    }[provider],
    hidden: {
      netlify: `<input type="hidden" name="form-name" value="${name}">`,
      endpoint: `<input type="hidden" name="_subject" value="${esc(subject)}">`,
    }[provider] || "",
  };
}

const honeypot = () => `<div class="hp" aria-hidden="true">
            <label for="company_website">Leave this field empty</label>
            <input type="text" id="company_website" name="company_website" tabindex="-1" autocomplete="off">
          </div>`;

function hash(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
}

/* Insights, newest first */
const INSIGHTS = [...INSIGHTS_RAW].sort((a, b) => b.date.localeCompare(a.date));
const insightsFor = (practiceSlug) => INSIGHTS.filter((a) => a.practice === practiceSlug);
const TODAY = new Date().toISOString().slice(0, 10);
/* Vacancies still open at build time (no closing date, or closing today or later). */
const VACANCIES = VACANCIES_RAW.filter((v) => !v.closes || v.closes >= TODAY);
const fmtDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const wordCount = (a) => a.body.flat().join(" ").split(/\s+/).length;
const readingTime = (a) => `${Math.max(1, Math.round(wordCount(a) / 200))} min read`;

function renderBody(blocks) {
  return blocks.map((b) => Array.isArray(b)
    ? `<ul>${b.map((li) => `<li>${esc(li)}</li>`).join("")}</ul>`
    : b.startsWith("## ") ? `<h2>${esc(b.slice(3))}</h2>` : `<p>${esc(b)}</p>`).join("\n        ");
}

function assertData() {
  const problems = [];
  for (const l of LAWYERS) for (const a of l.areas) if (!getPractice(a)) problems.push(`${l.slug}: unknown practice area "${a}"`);
  for (const p of PRACTICE_AREAS) if (!lawyersFor(p.slug).length) problems.push(`${p.slug}: no lawyers list this area`);
  for (const a of INSIGHTS) {
    if (!getPractice(a.practice)) problems.push(`insight ${a.slug}: unknown practice area "${a.practice}"`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date) || isNaN(Date.parse(a.date))) problems.push(`insight ${a.slug}: date must be YYYY-MM-DD`);
    if (!a.body?.length) problems.push(`insight ${a.slug}: empty body`);
  }
  for (const v of VACANCIES_RAW) {
    if (!v.slug || !v.title) problems.push(`vacancy ${v.slug || "(no slug)"}: slug and title are required`);
    if (v.closes && (!/^\d{4}-\d{2}-\d{2}$/.test(v.closes) || isNaN(Date.parse(v.closes)))) problems.push(`vacancy ${v.slug}: closes must be YYYY-MM-DD`);
  }
  const vslugs = VACANCIES_RAW.map((v) => v.slug);
  vslugs.forEach((s, i) => { if (vslugs.indexOf(s) !== i) problems.push(`duplicate vacancy slug "${s}"`); });
  const slugs = [...PRACTICE_AREAS, ...LAWYERS].map((x) => x.slug);
  const islugs = INSIGHTS.map((a) => a.slug);
  islugs.forEach((s, i) => { if (islugs.indexOf(s) !== i) problems.push(`duplicate insight slug "${s}"`); });
  slugs.forEach((s, i) => { if (slugs.indexOf(s) !== i) problems.push(`duplicate slug "${s}"`); });
  if (problems.length) { console.error("Data errors:\n  " + problems.join("\n  ")); process.exit(1); }
}

/* ------------------------------------------------------------------ images */
const PHOTO_EXTS = ["jpg", "jpeg", "webp", "png"];
const photos = {};

function monogramSvg(name) {
  const parts = name.split(/\s+/);
  const initials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf8ec"/><stop offset="1" stop-color="#efe9d2"/></linearGradient></defs>
<rect width="600" height="750" fill="url(#g)"/>
<rect x="30" y="30" width="540" height="690" fill="none" stroke="#c8b44e" stroke-opacity="0.6"/>
<text x="300" y="350" font-family="'DM Serif Display', Georgia, 'Times New Roman', serif" font-size="160" fill="#111111" text-anchor="middle" dominant-baseline="central">${esc(initials)}</text>
<line x1="265" y1="470" x2="335" y2="470" stroke="#c8b44e" stroke-width="2"/>
<text x="300" y="520" font-family="Helvetica, Arial, sans-serif" font-size="15" letter-spacing="5" fill="#5a5a5a" text-anchor="middle">PORTRAIT TO FOLLOW</text>
</svg>\n`;
}

function resolvePhotos() {
  const dir = path.join(OUT, "assets", "img", "team");
  fs.mkdirSync(dir, { recursive: true });
  for (const l of LAWYERS) {
    const ext = PHOTO_EXTS.find((e) => fs.existsSync(path.join(STATIC, "assets", "img", "team", `${l.slug}.${e}`)));
    if (ext) {
      photos[l.slug] = { src: `assets/img/team/${l.slug}.${ext}`, real: true };
    } else {
      fs.writeFileSync(path.join(dir, `${l.slug}.svg`), monogramSvg(l.name));
      photos[l.slug] = { src: `assets/img/team/${l.slug}.svg`, real: false };
    }
  }
}

function assertPhotos() {
  const keys = new Set(["independence-arch", "palace-of-justice", "coat-of-arms", "supreme-court-gate", "judicial-service", "supreme-court-aerial", "law-courts-street", "law-courts", "school-of-law", "accra-tower", ...PRACTICE_AREAS.map((p) => p.image)]);
  const missing = [];
  for (const k of keys) {
    if (!PHOTOS[k]) missing.push(`${k} (not in photos.mjs)`);
    for (const w of [800, 1600]) if (!fs.existsSync(path.join(STATIC, "assets/img/photos", `${k}-${w}.webp`))) missing.push(`${k}-${w}.webp`);
  }
  if (missing.length) { console.error("Missing photos:\n  " + missing.join("\n  ")); process.exit(1); }
}

/* Responsive photo. Decorative by default (alt=""), since text always accompanies it. */
function photo(c, key, { sizes = "100vw", eager = false, alt = "", hero = false } = {}) {
  const f = (w) => c.u(`assets/img/photos/${key}-${w}.webp`);
  const set = [`${f(800)} 800w`, `${f(1600)} 1600w`];
  if (hero) set.push(`${f(2400)} 2400w`);
  const cls = PHOTOS[key]?.position ? ` class="ph-${key}"` : "";
  return `<img src="${f(1600)}" srcset="${set.join(", ")}" sizes="${sizes}" alt="${esc(alt)}"${cls} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
/* Crop focus for photos that set `position` in photos.mjs (appended to site.css at build time). */
const photoCss = () => "\n/* Photo crops (generated from src/data/photos.mjs) */\n" +
  Object.entries(PHOTOS).filter(([, p]) => p.position).map(([k, p]) => `.ph-${k} { object-position: ${p.position}; }`).join("\n") + "\n";

/* ------------------------------------------------------------------ shared components */
const NAV = [
  { label: "The Firm", path: "the-firm/", section: "firm" },
  { label: "Practice Areas", path: "practice-areas/", section: "practice" },
  { label: "Our Lawyers", path: "our-lawyers/", section: "lawyers" },
  ...(INSIGHTS_RAW.length ? [{ label: "Insights", path: "insights/", section: "insights" }] : []),
  { label: "Careers", path: "careers/", section: "careers" },
  { label: "Contact", path: "contact/", section: "contact" },
];

const PRINCIPLES = [
  ["Precision", "Careful research, accurate drafting and attention to detail at every stage of a matter."],
  ["Strategy", "Advice aligned with the commercial realities and operational objectives of each client."],
  ["Clarity", "The legal position and the available options, explained plainly so clients can decide with confidence."],
  ["Integrity", "Discretion, independence and respect for our professional obligations in everything we do."],
];

const BACKGROUNDS = [
  ["Land administration", "Grounding in land administration, due diligence and property documentation from the Lands Commission.", ["jacob-dickson-bani"]],
  ["Quantity surveying & construction", "A Chartered Quantity Surveyor within the partnership brings more than 30 years of construction experience to construction and infrastructure matters.", ["samuel-bedu-affel"]],
  ["Auditing & compliance", "More than fifteen years in quality management and international certification auditing, including as Lead Auditor & Trainer at Control Union Certifications, alongside senior risk and compliance experience.", ["yaw-biney-aggor", "lynette-whyte-mensah"]],
  ["Mediation", "A certified mediator with an LL.M. in Alternative Dispute Resolution and more than fifty court-connected mediations.", ["edna-sedem-abotsi"]],
  ["Public institutions", "Experience within the Ministry of Foreign Affairs, the Electoral Commission of Ghana and the Commission on Human Rights and Administrative Justice.", ["evelyn-rita-kpobi", "jonathan-okine", "isaac-nyarko"]],
  ["Courtroom & public defence", "Practical courtroom exposure across the district courts, public defence practice and court administration.", ["jennifer-quansah"]],
];

const ICON = {
  phone: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  mail: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="1"/><path d="m22 6-10 7L2 6"/></svg>',
  box: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>',
};

function makeCtx(depth) {
  const rel = typeof depth === "string" ? depth : "../".repeat(depth);
  const u = (p = "") => (rel + p) || "./";
  return { rel, u };
}

const breadcrumb = (c, crumbs) => `
      <nav class="breadcrumb" aria-label="Breadcrumb"><ol>
        <li><a href="${c.u()}">Home</a></li>${crumbs.map(([label, p]) => p
          ? `<li><a href="${c.u(p)}">${esc(label)}</a></li>`
          : `<li><span aria-current="page">${esc(label)}</span></li>`).join("")}
      </ol></nav>`;

const pageHeader = (c, { crumbs, eyebrow, title, lead, image, variant = "", meta = "" }) => `
  <section class="page-header ${image ? "page-header--photo" : "page-header--plain"}${variant ? ` page-header--${variant}` : ""}">
    ${image ? `<div class="backdrop">${photo(c, image, { eager: true })}</div>` : ""}
    <div class="container">${breadcrumb(c, crumbs)}
      ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ""}
      <h1>${esc(title)}</h1>
      ${lead ? `<p class="lead">${esc(lead)}</p>` : ""}
      ${meta ? `<p class="page-header__meta">${meta}</p>` : ""}
    </div>
  </section>`;

const sectionHead = (eyebrow, title, lead) => `
      <div class="section-head">
        <p class="eyebrow">${esc(eyebrow)}</p>
        <h2>${esc(title)}</h2>
        ${lead ? `<p class="lead">${esc(lead)}</p>` : ""}
      </div>`;

const practiceCards = (c, headingLevel = "h3") => `
      <div class="pcards">${PRACTICE_AREAS.map((p, i) => `
        <a class="pcard" href="${c.u(`practice-areas/${p.slug}/`)}">
          <span class="pcard__media">${photo(c, p.image, { sizes: "(min-width: 1080px) 25vw, (min-width: 640px) 50vw, 100vw" })}</span>
          <div class="pcard__body">
            <span class="pcard__num" aria-hidden="true">${num(i)}</span>
            <${headingLevel} class="pcard__title">${esc(p.title)}</${headingLevel}>
            <div class="pcard__reveal"><div>
              <span class="pcard__summary">${esc(p.summary)}</span>
              <span class="pcard__more" aria-hidden="true">Learn more →</span>
            </div></div>
          </div>
        </a>`).join("")}
      </div>`;

const principlesGrid = () => `
      <div class="principles">${PRINCIPLES.map(([t, d], i) => `
        <div class="principle">
          <span class="principle__num" aria-hidden="true">${num(i)}</span>
          <h3>${esc(t)}</h3>
          <p>${esc(d)}</p>
        </div>`).join("")}
      </div>`;

const backgroundsSection = (c, title, lead) => `
  <section class="section section--navy">
    <div class="container">
      ${sectionHead("Experience Beyond the Law", title, lead)}
      <div class="backgrounds">${BACKGROUNDS.map(([t, d, slugs], i) => `
        <div class="background">
          <span class="background__num" aria-hidden="true">${num(i)}</span>
          <h3>${esc(t)}</h3>
          <p>${esc(d)}</p>
          <div class="background__people">${slugs.map((s) => `<a href="${c.u(`our-lawyers/${s}/`)}">${esc(getLawyer(s).name)} →</a>`).join("")}</div>
        </div>`).join("")}
      </div>
    </div>
  </section>`;

const statsSection = () => `
  <section class="stats" aria-label="The firm in figures">
    <div class="container stats__grid">
      <div class="stat"><span class="stat__value"><span data-count="${PRACTICE_AREAS.length}">${PRACTICE_AREAS.length}</span></span><span class="stat__label">Practice areas across corporate, regulatory and disputes work</span></div>
      <div class="stat"><span class="stat__value"><span data-count="${QUALIFIED.length}">${QUALIFIED.length}</span></span><span class="stat__label">Lawyers, led by ${LAWYERS.filter((l) => l.group === "partners").length} partners</span></div>
      <div class="stat"><span class="stat__value"><span data-count="50">50</span><sup>+</sup></span><span class="stat__label">Court-connected mediations conducted by our lead associate</span></div>
      <div class="stat"><span class="stat__value"><span data-count="15">15</span><sup>+</sup></span><span class="stat__label">Years of senior public institutional experience in our governance practice</span></div>
    </div>
  </section>`;

const teamCard = (c, l) => `
        <a class="team-card" href="${c.u(`our-lawyers/${l.slug}/`)}">
          <div class="team-card__photo"><img src="${c.u(photos[l.slug].src)}" alt="" width="600" height="750" loading="lazy" decoding="async"></div>
          <span class="team-card__role">${esc(l.role)}</span>
          <h3 class="team-card__name">${esc(l.name)}</h3>
          <span class="team-card__focus">${esc(l.focus)}</span>
        </a>`;

const teamGrid = (c, list, { cols4 = false } = {}) => `
      <div class="team-grid${cols4 ? " team-grid--4" : ""}">${list.map((l) => teamCard(c, l)).join("")}
      </div>`;

const insightCards = (c, list, headingLevel = "h3") => `
      <div class="icards">${list.map((a) => {
        const p = getPractice(a.practice);
        return `
        <a class="icard" href="${c.u(`insights/${a.slug}/`)}">
          <span class="icard__media">${photo(c, p.image, { sizes: "(min-width: 1000px) 33vw, (min-width: 680px) 50vw, 100vw" })}</span>
          <div class="icard__body">
            <span class="icard__cat">${esc(p.title)}</span>
            <${headingLevel} class="icard__title">${esc(a.title)}</${headingLevel}>
            <span class="icard__summary">${esc(a.summary)}</span>
            <span class="icard__meta"><time datetime="${a.date}">${fmtDate(a.date)}</time> · ${readingTime(a)}</span>
          </div>
        </a>`;
      }).join("")}
      </div>`;

const ctaSection = (c, title, text, { call = true } = {}) => `
  <section class="cta">
    <div class="cta__bg">${photo(c, "coat-of-arms")}</div>
    <div class="container">
      <p class="eyebrow">Get in Touch</p>
      <h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
      <div class="cta__actions">
        <a href="${c.u("contact/")}" class="btn btn--bronze">Request a Consultation</a>
        ${call ? `<a href="${FIRM.phoneHref}" class="btn btn--outline-light">Call&nbsp;${PHONE}</a>` : ""}
      </div>
    </div>
  </section>`;

const mapFrame = () => `<div class="map"><iframe src="${mapEmbedUrl}" title="Map showing ${esc(FIRM.name)} at ${esc(fullAddress)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>`;

const addressLines = () => `${esc(FIRM.address.street)}<br>${esc(FIRM.address.locality)}, ${esc(FIRM.address.city)}<br>${esc(FIRM.address.country)}`;

const contactBlocks = () => [
  `<div class="info-block"><h3 class="label">Office</h3><address>${addressLines()}</address></div>`,
  `<div class="info-block"><h3 class="label">Postal Address</h3><p>${esc(FIRM.postal)}</p></div>`,
  `<div class="info-block"><h3 class="label">Telephone</h3><p><a href="${FIRM.phoneHref}">${PHONE}</a></p></div>`,
  FIRM.email ? `<div class="info-block"><h3 class="label">Email</h3><p><a href="mailto:${esc(FIRM.email)}">${esc(FIRM.email)}</a></p></div>` : "",
  FIRM.hours.length ? `<div class="info-block"><h3 class="label">Office Hours</h3><p>${FIRM.hours.map((h) => `${esc(h.days)}: ${esc(h.hours)}`).join("<br>")}</p></div>` : "",
].filter(Boolean).join("\n          ");

/* ------------------------------------------------------------------ structured data */
const orgId = siteUrl ? `${siteUrl}/#firm` : undefined;
function orgSchema({ full = false } = {}) {
  const o = {
    "@context": "https://schema.org",
    "@type": "LegalService",
    ...(orgId && { "@id": orgId, url: `${siteUrl}/`, image: abs("assets/img/og-image.jpg"), logo: abs("assets/img/brand/bab-logo.png") }),
    name: FIRM.name,
    telephone: FIRM.phoneHref.replace("tel:", ""),
    ...(FIRM.email && { email: FIRM.email }),
    address: {
      "@type": "PostalAddress",
      streetAddress: FIRM.address.street,
      addressLocality: `${FIRM.address.locality}, ${FIRM.address.city}`,
      addressCountry: FIRM.address.countryCode,
    },
    areaServed: { "@type": "Country", name: "Ghana" },
  };
  if (full) {
    o.description = "A modern Ghanaian law partnership providing legal advisory and representation across complex commercial, regulatory and dispute resolution matters.";
    o.knowsAbout = PRACTICE_AREAS.map((p) => p.title);
    o.employee = LAWYERS.map((l) => ({ "@type": "Person", name: l.name, jobTitle: l.role, ...(siteUrl && { url: abs(`our-lawyers/${l.slug}/`) }) }));
  }
  return o;
}
function personSchema(l) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: l.name,
    jobTitle: l.role,
    ...(siteUrl && { url: abs(`our-lawyers/${l.slug}/`) }),
    ...(siteUrl && photos[l.slug].real && { image: abs(photos[l.slug].src) }),
    worksFor: { "@type": "LegalService", name: FIRM.name, ...(orgId && { "@id": orgId }) },
    ...(l.education.length && { alumniOf: [...new Set(l.education.map(([, inst]) => inst).filter(Boolean))].map((n) => ({ "@type": "EducationalOrganization", name: n })) }),
    ...(l.memberships.length && { memberOf: l.memberships.map((n) => ({ "@type": "Organization", name: n })) }),
    ...(l.areas.length && { knowsAbout: l.areas.map((a) => getPractice(a).title) }),
  };
}

/* ------------------------------------------------------------------ layout */
let CSS_V = "", JS_V = "", LOGO_V = "";
const INLINE_JS = 'document.documentElement.className = "js";';

function layout(c, page) {
  const title = page.title ? `${page.title} | ${FIRM.name}` : `${FIRM.name} | ${FIRM.descriptor}, Accra`;
  const canonical = siteUrl && page.url !== null ? abs(page.url) : "";
  const ogImage = abs("assets/img/og-image.jpg");
  const navLinks = NAV.map((n) => `<a href="${c.u(n.path)}"${page.section === n.section ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("\n        ");
  const schemas = (page.schema || []).map((s) => `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, "\\u003c")}</script>`).join("\n");

  return `<!DOCTYPE html>
<!-- Generated by src/build.mjs. Do not edit this file: change src/ and run \`npm run build\`. -->
<html lang="en-GB" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">\n' : ""}${canonical ? `<link rel="canonical" href="${canonical}">\n` : ""}<meta name="theme-color" content="${SITE.themeColor}">
<meta property="og:type" content="${page.ogType || "website"}">
<meta property="og:site_name" content="${esc(FIRM.name)}">
<meta property="og:title" content="${esc(page.title || FIRM.name)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:locale" content="${SITE.locale}">
${canonical ? `<meta property="og:url" content="${canonical}">\n` : ""}${ogImage ? `<meta property="og:image" content="${ogImage}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n` : ""}<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${c.u("favicon.svg")}" type="image/svg+xml">
<link rel="icon" href="${c.u("favicon-32.png")}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${c.u("apple-touch-icon.png")}">
<link rel="manifest" href="${c.u("site.webmanifest")}">
<script>${INLINE_JS}</script>
<link rel="preload" href="${c.u("assets/fonts/playfair-display-var.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${c.u("assets/fonts/inter-var.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${c.u("assets/css/site.css")}?v=${CSS_V}">
${schemas}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

<header class="masthead">
  <div class="topbar">
    <div class="container topbar__inner">
      <div class="topbar__group">
        <span class="topbar__item">${ICON.pin}${esc(FIRM.address.street)}, ${esc(FIRM.address.locality)}, ${esc(FIRM.address.city)}</span>
        <span class="topbar__item">${ICON.box}${esc(FIRM.postal)}</span>
      </div>
      <div class="topbar__group">
        ${FIRM.email ? `<a class="topbar__item" href="mailto:${esc(FIRM.email)}">${ICON.mail}${esc(FIRM.email)}</a>` : ""}
        <a class="topbar__item" href="${FIRM.phoneHref}">${ICON.phone}${PHONE}</a>
      </div>
    </div>
  </div>
  <div class="header">
    <div class="container header__inner">
      <a href="${c.u()}" class="brand" aria-label="${esc(FIRM.name)}, ${esc(FIRM.descriptor)}: home">
        ${logo(c)}
      </a>
      <nav class="nav-desktop" aria-label="Primary">
        ${navLinks}
      </nav>
      <a href="${c.u("contact/")}" class="btn btn--primary header__cta">Request a Consultation</a>
      <button type="button" class="menu-toggle" aria-expanded="false" aria-controls="mobile-menu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="9" y1="17" x2="21" y2="17"/></svg>
        <span>Menu</span>
      </button>
    </div>
  </div>
</header>

<div class="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Site menu" hidden>
  <div class="mobile-menu__top">
    <a href="${c.u()}" class="brand" aria-label="${esc(FIRM.name)}: home">${logo(c)}</a>
    <button type="button" class="mobile-menu__close">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      <span>Close</span>
    </button>
  </div>
  <nav aria-label="Mobile">
    <a href="${c.u()}"${page.section === "home" ? ' aria-current="page"' : ""}>Home</a>
        ${navLinks}
  </nav>
  <div class="mobile-menu__foot">
    <a href="${c.u("contact/")}" class="btn btn--bronze btn--block">Request a Consultation</a>
    <p><a href="${FIRM.phoneHref}">${PHONE}</a>${FIRM.email ? `<br><a href="mailto:${esc(FIRM.email)}">${esc(FIRM.email)}</a>` : ""}<br>${esc(FIRM.address.street)}, ${esc(FIRM.address.locality)}, ${esc(FIRM.address.city)}<br>${esc(FIRM.postal)}</p>
  </div>
</div>

<main id="main" tabindex="-1">
${page.body}
</main>

<footer class="footer">
  <div class="footer__top">
    <div class="container footer__top-inner">
      <a href="${c.u()}" class="brand" aria-label="${esc(FIRM.name)}, ${esc(FIRM.descriptor)}: home">
        ${logo(c, "lockup-full", "brand__logo--full")}
      </a>
      <a href="${c.u("contact/")}" class="btn btn--bronze">Request a Consultation</a>
    </div>
  </div>
  <div class="container">
    <div class="footer__grid">
      <div>
        <h2 class="footer__heading">About</h2>
        <p class="footer__about">A modern Ghanaian law partnership built on precision, strategy and professional excellence, providing advisory and representation across commercial, regulatory and dispute resolution matters.</p>
      </div>
      <div>
        <h2 class="footer__heading">The Firm</h2>
        <ul>
          <li><a href="${c.u("the-firm/")}">About Us</a></li>
          <li><a href="${c.u("our-lawyers/")}">Our Lawyers</a></li>
          <li><a href="${c.u("practice-areas/")}">Practice Areas</a></li>
          ${INSIGHTS.length ? `<li><a href="${c.u("insights/")}">Insights</a></li>` : ""}
          <li><a href="${c.u("careers/")}">Careers</a></li>
          <li><a href="${c.u("contact/")}">Contact</a></li>
        </ul>
      </div>
      <div>
        <h2 class="footer__heading">Practice Areas</h2>
        <ul>
          ${PRACTICE_AREAS.map((p) => `<li><a href="${c.u(`practice-areas/${p.slug}/`)}">${esc(p.title)}</a></li>`).join("\n          ")}
        </ul>
      </div>
      <div>
        <h2 class="footer__heading">Contact</h2>
        <address>
          ${addressLines()}<br>
          ${esc(FIRM.postal)}<br><br>
          <a href="${FIRM.phoneHref}">${PHONE}</a>${FIRM.email ? `<br>\n          <a href="mailto:${esc(FIRM.email)}">${esc(FIRM.email)}</a>` : ""}
        </address>
      </div>
    </div>
  </div>
  <div class="footer__bottom">
    <div class="container footer__bottom-inner">
      <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(FIRM.name)}. All rights reserved.</p>
      <p>Information on this website is general and does not constitute legal advice.</p>
      <nav class="footer__legal" aria-label="Legal">
        <a href="${c.u("privacy-policy/")}">Privacy Policy</a>
        <a href="${c.u("legal-notice/")}">Legal Notice</a>
      </nav>
    </div>
  </div>
</footer>

<script src="${c.u("assets/js/site.js")}?v=${JS_V}" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ pages */
function pageHome(c) {
  const partners = LAWYERS.filter((l) => l.group === "partners");
  return {
    url: "", section: "home", title: null,
    description: "Bani-Affel Biney & Partners is a full-service corporate and litigation law firm in Accra, Ghana, advising on corporate, real estate and construction, finance, technology, environmental, governance and dispute resolution matters.",
    schema: [orgSchema({ full: true })],
    body: `
  <section class="hero">
    <div class="backdrop">${photo(c, "independence-arch", { eager: true, hero: true })}</div>
    <div class="container hero__content">
      <h1>Precision. Strategy. Professional excellence.</h1>
      <p class="hero__lead">${esc(FIRM.name)} is a modern Ghanaian law partnership providing legal advisory and representation across complex commercial, regulatory and dispute resolution matters.</p>
      <div class="hero__actions">
        <a href="${c.u("contact/")}" class="btn btn--bronze">Request a Consultation</a>
        <a href="${c.u("the-firm/")}" class="btn btn--outline-light">About the Firm</a>
      </div>
    </div>
    <div class="hero__foot">
      <div class="container hero__foot-inner">
        <a href="${c.u("practice-areas/")}"><span>Our practice areas</span><span aria-hidden="true">→</span></a>
        <a href="${c.u("our-lawyers/")}"><span>Meet our lawyers</span><span aria-hidden="true">→</span></a>
        <a href="${FIRM.phoneHref}"><span>Call&nbsp;${PHONE}</span><span aria-hidden="true">→</span></a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="intro">
        <div class="intro__media">
          <figure>${photo(c, "palace-of-justice", { sizes: "(min-width: 900px) 45vw, 100vw" })}</figure>
          <div class="intro__badge"><strong>Full-service corporate &amp; litigation practice</strong><span>Adenta, Accra</span></div>
        </div>
        <div class="intro__body">
          <p class="eyebrow">The Firm</p>
          <h2>A modern Ghanaian law partnership.</h2>
          <p class="lead">We bring together lawyers with diverse professional backgrounds, combining legal sophistication with practical insight to deliver clarity, confidence and measurable value to our clients.</p>
          <p>Structured as a full-service corporate and litigation practice, the firm advises on and represents clients in corporate transactions, infrastructure and construction, real estate, governance, environmental regulation, labour relations, technology law and high-stakes litigation.</p>
          <p>Our solutions are not only legally sound, but strategically aligned with the commercial realities and operational objectives of the people and organisations we act for.</p>
          <a href="${c.u("the-firm/")}" class="link">Discover the firm</a>
        </div>
      </div>
    </div>
  </section>

  ${statsSection()}

  <section class="section section--ivory">
    <div class="container">
      <div class="section-head section-head--split">
        <div>
          <p class="eyebrow">Our Expertise</p>
          <h2>Practice areas.</h2>
          <p class="lead">Advisory and representation across eight areas of law, for businesses, investors, public institutions and individuals.</p>
        </div>
        <a href="${c.u("practice-areas/")}" class="link">View all practice areas</a>
      </div>
      ${practiceCards(c)}
    </div>
  </section>

  ${backgroundsSection(c, "Backgrounds that shape better advice.", "Our lawyers bring experience from quantity surveying and construction, compliance auditing, land administration, mediation and senior public service. That breadth informs advice that works in practice, not only on paper.")}

  <section class="section">
    <div class="container">
      <div class="section-head section-head--split">
        <div>
          <p class="eyebrow">Leadership</p>
          <h2>Our partners.</h2>
        </div>
        <a href="${c.u("our-lawyers/")}" class="link">Meet the full team</a>
      </div>
      ${teamGrid(c, partners)}
    </div>
  </section>

  ${INSIGHTS.length ? `<section class="section section--ivory">
    <div class="container">
      <div class="section-head section-head--split">
        <div>
          <p class="eyebrow">Insights</p>
          <h2>Latest insights.</h2>
          <p class="lead">Practical guidance from our practice on the legal questions clients ask us most.</p>
        </div>
        <a href="${c.u("insights/")}" class="link">All insights</a>
      </div>
      ${insightCards(c, INSIGHTS.slice(0, 3))}
    </div>
  </section>` : ""}

  ${ctaSection(c, "Let's discuss your legal needs.", "Whether you are planning a transaction, managing a regulatory question or facing a dispute, begin with a conversation about your circumstances.")}

  <section class="section">
    <div class="container">
      ${sectionHead("Visit Us", "Our office in Adenta, Accra.")}
      <div class="location">
        <div class="info-stack">
          ${contactBlocks()}
          <div><a href="${directionsUrl}" target="_blank" rel="noopener" class="btn btn--secondary">Get Directions<span class="sr-only"> (opens Google Maps in a new tab)</span></a></div>
        </div>
        ${mapFrame()}
      </div>
    </div>
  </section>`,
  };
}

function pageFirm(c) {
  const partners = LAWYERS.filter((l) => l.group === "partners");
  const affiliations = [
    "Ghana Bar Association",
    "Commonwealth Lawyers Association",
    "Greater Accra Court-Connected Mediators Association",
    "Ghana Association of Certified Mediators and Arbitrators (certified mediation practice)",
    "Royal Institution of Chartered Surveyors (RICS)",
    "Association for the Advancement of Cost Engineering International (AACE)",
  ];
  return {
    url: "the-firm/", section: "firm", title: "The Firm",
    description: "About Bani-Affel Biney & Partners: a modern Ghanaian law partnership built on precision, strategy and professional excellence, based in Adenta, Accra.",
    schema: [orgSchema({ full: true })],
    body: `
  ${pageHeader(c, {
    crumbs: [["The Firm"]],
    eyebrow: "The Firm",
    title: "Built on precision, strategy and professional excellence.",
    lead: `${FIRM.name} is a modern Ghanaian law partnership delivering clarity, confidence and measurable value to clients across commercial, regulatory and dispute resolution matters.`,
    image: "supreme-court-gate",
  })}

  <section class="section">
    <div class="container">
      <div class="intro">
        <div class="intro__body">
          <p class="eyebrow">Firm Profile</p>
          <h2>Legal sophistication, practical insight.</h2>
          <p class="lead">${esc(FIRM.name)} is a modern Ghanaian law partnership built on precision, strategy and an unwavering commitment to professional excellence.</p>
          <p>The firm brings together dynamic lawyers with diverse professional backgrounds, combining legal sophistication with practical insight to deliver clarity, confidence and measurable value to clients.</p>
          <p>Structured as a full-service corporate and litigation practice, the firm provides legal advisory and representation across complex commercial, regulatory and dispute resolution matters. Our practice spans corporate transactions, infrastructure and construction, real estate, governance, environmental regulation, labour relations, technology law and high-stakes litigation.</p>
          <p>With a forward-thinking team of capable lawyers, we deliver solutions that are not only legally sound but strategically aligned with the commercial realities and operational objectives of our clients.</p>
        </div>
        <div class="intro__media">
          <figure>${photo(c, "judicial-service", { sizes: "(min-width: 900px) 45vw, 100vw" })}</figure>
          <div class="intro__badge"><strong>${QUALIFIED.length} lawyers · ${PRACTICE_AREAS.length} practice areas</strong><span>Led by ${partners.length} partners</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--ivory">
    <div class="container">
      ${sectionHead("Our Approach", "What clients can expect from us.")}
      ${principlesGrid()}
    </div>
  </section>

  ${backgroundsSection(c, "A team with diverse professional backgrounds.", "Many of our lawyers came to legal practice with substantial careers behind them. Their experience gives the firm a practical understanding of how projects, institutions and compliance systems really work.")}

  <section class="section">
    <div class="container">
      <div class="section-head section-head--split">
        <div>
          <p class="eyebrow">Leadership</p>
          <h2>Our partners.</h2>
        </div>
        <a href="${c.u("our-lawyers/")}" class="link">Meet the full team</a>
      </div>
      ${teamGrid(c, partners)}
    </div>
  </section>

  <section class="section section--ivory">
    <div class="container">
      ${sectionHead("Affiliations", "Professional memberships.", "Our lawyers hold memberships and certifications with professional bodies including the following.")}
      <ul class="affiliations">
        ${affiliations.map((a) => `<li>${esc(a)}</li>`).join("\n        ")}
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="container">
      ${sectionHead("At a Glance", "The firm in brief.")}
      <dl class="glance">
        <div><dt>Practice</dt><dd>Full-service corporate &amp; litigation</dd></div>
        <div><dt>Practice areas</dt><dd>${PRACTICE_AREAS.map((p) => esc(p.title)).join(" · ")}</dd></div>
        <div><dt>Team</dt><dd>${QUALIFIED.length} lawyers, led by ${partners.length} partners</dd></div>
        <div><dt>Office</dt><dd>${esc(fullAddress)}</dd></div>
        <div><dt>Post</dt><dd>${esc(FIRM.postal)}</dd></div>
        <div><dt>Telephone</dt><dd><a href="${FIRM.phoneHref}">${PHONE}</a></dd></div>
      </dl>
    </div>
  </section>

  ${ctaSection(c, "Speak with our team.", "Tell us about your matter and we will put you in touch with the right lawyer.")}`,
  };
}

function pagePracticeIndex(c) {
  return {
    url: "practice-areas/", section: "practice", title: "Practice Areas",
    description: "Legal services from Bani-Affel Biney & Partners: corporate and commercial, real estate and construction, banking and finance, technology and data protection, environmental, governance and electoral, ADR and mediation, and litigation.",
    body: `
  ${pageHeader(c, {
    crumbs: [["Practice Areas"]],
    eyebrow: "Our Expertise",
    title: "Advisory and representation across complex matters.",
    lead: "We act for businesses, investors, public institutions and individuals across eight areas of practice, bringing legal precision and commercial judgment to each.",
    image: "supreme-court-aerial",
  })}

  <section class="section">
    <div class="container">${practiceCards(c, "h2")}</div>
  </section>

  ${ctaSection(c, "Not sure where your matter fits?", "Many matters touch more than one area of law. Describe your situation and we will direct it to the right lawyers.")}`,
  };
}

function pagePractice(c, p, i) {
  const team = lawyersFor(p.slug);
  const others = PRACTICE_AREAS.filter((x) => x.slug !== p.slug);
  return {
    url: `practice-areas/${p.slug}/`, section: "practice", title: p.title,
    description: `${p.title} at ${FIRM.name}, Accra: ${p.summary}`,
    body: `
  ${pageHeader(c, {
    crumbs: [["Practice Areas", "practice-areas/"], [p.title]],
    eyebrow: `Practice Area ${num(i)}`,
    title: p.title,
    lead: p.summary,
    image: p.image,
  })}

  <div class="container">
    <div class="detail-layout">
      <div class="prose">
        <p>${esc(p.intro)}</p>
        <h2>How we can help</h2>
        <ul class="rule-list">
          ${p.matters.map((m) => `<li>${esc(m)}</li>`).join("\n          ")}
        </ul>
        <h2>Our approach</h2>
        ${p.approach.map((t) => `<p>${esc(t)}</p>`).join("\n        ")}
        ${p.legislation.length ? `<h2>Key legal frameworks</h2>
        <p>Our advice in this area regularly draws on legislation including:</p>
        <ul class="rule-list">
          ${p.legislation.map((m) => `<li>${esc(m)}</li>`).join("\n          ")}
        </ul>` : ""}
        <p class="notice-box">This page provides general information about our services and does not constitute legal advice. Please <a href="${c.u("contact/")}">contact us</a> to discuss your specific circumstances.</p>
      </div>
      <aside class="sidebar">
        <div class="card">
          <h2 class="label">Key Contacts</h2>
          <ul class="card-list">
            ${team.map((l) => `<li><a class="person-mini" href="${c.u(`our-lawyers/${l.slug}/`)}"><img src="${c.u(photos[l.slug].src)}" alt="" width="56" height="70" loading="lazy"><span><span class="person-mini__name">${esc(l.name)}</span><span class="person-mini__role">${esc(l.role)}</span></span></a></li>`).join("\n            ")}
          </ul>
        </div>
        <div class="card card--navy">
          <h2 class="label">Speak With Us</h2>
          <h3>Discuss your matter</h3>
          <p>Tell us about your matter and we will arrange a consultation with the right lawyer.</p>
          <a href="${c.u("contact/")}" class="btn btn--bronze btn--block">Request a Consultation</a>
        </div>
        ${insightsFor(p.slug).length ? `<div class="card">
          <h2 class="label">Related Insights</h2>
          <ul class="card-list">
            ${insightsFor(p.slug).map((a) => `<li><a href="${c.u(`insights/${a.slug}/`)}">${esc(a.title)}</a></li>`).join("\n            ")}
          </ul>
        </div>` : ""}
        <div class="card">
          <h2 class="label">Other Practice Areas</h2>
          <ul class="card-list">
            ${others.map((o) => `<li><a href="${c.u(`practice-areas/${o.slug}/`)}">${esc(o.title)}</a></li>`).join("\n            ")}
          </ul>
        </div>
      </aside>
    </div>
  </div>`,
  };
}

function pageLawyersIndex(c) {
  return {
    url: "our-lawyers/", section: "lawyers", title: "Our Lawyers",
    description: `Meet the team at ${FIRM.name}: partners, of counsel, associates and pupils advising on corporate, property, regulatory, governance, mediation and litigation matters in Ghana.`,
    body: `
  ${pageHeader(c, {
    crumbs: [["Our Lawyers"]],
    eyebrow: "Our People",
    title: "Capable lawyers with diverse professional backgrounds.",
    lead: "Our team combines legal training with experience in quantity surveying and construction, compliance auditing, land administration, mediation and senior public service.",
    image: "law-courts-street",
  })}

  <section class="section">
    <div class="container">
      ${TEAM_GROUPS.map(([key, title]) => [title, LAWYERS.filter((l) => l.group === key), key]).filter(([, list]) => list.length).map(([title, list, key]) => `<div class="team-group">
        <h2 class="team-group__title">${esc(title)}</h2>
        ${teamGrid(c, list, { cols4: key !== "partners" })}
      </div>`).join("\n      ")}
    </div>
  </section>

  ${ctaSection(c, "Speak with the right lawyer.", "Tell us about your matter and we will connect you with the member of our team best placed to help.")}`,
  };
}

function pageLawyer(c, l, i) {
  const prev = LAWYERS[(i - 1 + LAWYERS.length) % LAWYERS.length];
  const next = LAWYERS[(i + 1) % LAWYERS.length];
  const pic = photos[l.slug];
  const credList = (rows) => `<ul class="cred-list">
          ${rows.map(([a, b]) => `<li><span class="cred-list__primary">${esc(a)}</span>${b ? `<span class="cred-list__secondary">${esc(b)}</span>` : ""}</li>`).join("\n          ")}
        </ul>`;
  return {
    url: `our-lawyers/${l.slug}/`, section: "lawyers", title: `${l.name}, ${l.role}`, ogType: "profile",
    description: `${l.name}, ${l.role} at ${FIRM.name}, Accra. ${l.focus}`,
    schema: [personSchema(l)],
    body: `
  ${pageHeader(c, {
    crumbs: [["Our Lawyers", "our-lawyers/"], [l.name]],
    eyebrow: l.role,
    title: l.honorific ? `${l.name}, ${l.honorific}` : l.name,
    lead: l.focus,
    variant: "profile",
  })}

  <div class="container">
    <div class="profile">
      <aside class="profile__aside">
        <div class="profile__photo"><img src="${c.u(pic.src)}" alt="${pic.real ? `Portrait of ${esc(l.name)}` : ""}" width="600" height="750"></div>
        <a href="${c.u("contact/")}" class="btn btn--primary">${l.lawyer === false ? "Contact the Firm" : "Request a Consultation"}</a>
        ${l.areas.length ? `<div class="card">
          <h2 class="label">Practice Areas</h2>
          <ul class="card-list">
            ${l.areas.map((a) => `<li><a href="${c.u(`practice-areas/${a}/`)}">${esc(getPractice(a).title)}</a></li>`).join("\n            ")}
          </ul>
        </div>` : ""}
      </aside>

      <div class="profile__main">
        ${l.facts ? `<div class="facts">
          ${l.facts.map(([v, t]) => `<div class="fact"><div class="fact__value">${esc(v)}</div><div class="fact__label">${esc(t)}</div></div>`).join("\n          ")}
        </div>` : ""}
        <section class="prose" aria-labelledby="bio-title">
          <h2 class="sr-only" id="bio-title">Profile</h2>
          ${l.bio.map((p) => `<p>${esc(p)}</p>`).join("\n          ")}
        </section>
        ${l.keyAreas ? `<section>
          <h2 class="label">Key Areas of Practice</h2>
          <ul class="tag-list">${l.keyAreas.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>
        </section>` : ""}
        ${l.experience.length ? `<section>
          <h2 class="label">Experience</h2>
          ${credList(l.experience)}
        </section>` : ""}
        ${l.education.length ? `<section>
          <h2 class="label">Education &amp; Qualifications</h2>
          ${credList(l.education)}
        </section>` : ""}
        ${l.honours?.length ? `<section>
          <h2 class="label">Awards &amp; Recognition</h2>
          ${credList(l.honours)}
        </section>` : ""}
        ${l.memberships.length ? `<section>
          <h2 class="label">Professional Memberships</h2>
          <ul class="tag-list">${l.memberships.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>
        </section>` : ""}
        ${l.areas.length ? `<section class="profile__areas-sm">
          <h2 class="label">Practice Areas</h2>
          <ul class="card-list">
            ${l.areas.map((a) => `<li><a href="${c.u(`practice-areas/${a}/`)}">${esc(getPractice(a).title)}</a></li>`).join("\n            ")}
          </ul>
        </section>` : ""}
      </div>
    </div>

    <nav class="profile-nav" aria-label="More of our team">
      <a href="${c.u(`our-lawyers/${prev.slug}/`)}" rel="prev"><span>← Previous</span><span>${esc(prev.name)}</span></a>
      <a href="${c.u(`our-lawyers/${next.slug}/`)}" rel="next"><span>Next →</span><span>${esc(next.name)}</span></a>
    </nav>
  </div>

  ${l.lawyer === false
    ? ctaSection(c, "Speak with our team.", "Tell us about your matter and we will put you in touch with the right lawyer.")
    : ctaSection(c, `Speak with ${l.knownAs || firstName(l)} and the team.`, "Tell us about your matter and we will arrange a consultation.")}`,
  };
}

function pageInsightsIndex(c) {
  return {
    url: "insights/", section: "insights", title: "Insights",
    description: `Insights from ${FIRM.name}: practical guidance on land and property, data protection, mediation and other legal questions affecting businesses and individuals in Ghana.`,
    body: `
  ${pageHeader(c, {
    crumbs: [["Insights"]],
    eyebrow: "Insights",
    title: "Practical guidance on the legal questions that matter.",
    lead: "Short, plain-language guides from our practice on issues our clients ask us about most often.",
    image: "law-courts",
  })}

  <section class="section">
    <div class="container">${insightCards(c, INSIGHTS, "h2")}</div>
  </section>

  ${ctaSection(c, "Have a question about your own situation?", "Our insights are general. For advice on your circumstances, speak with our team.")}`,
  };
}

function pageInsight(c, a) {
  const p = getPractice(a.practice);
  const team = lawyersFor(a.practice);
  const more = INSIGHTS.filter((x) => x.slug !== a.slug).slice(0, 3);
  const url = abs(`insights/${a.slug}/`);
  return {
    url: `insights/${a.slug}/`, section: "insights", title: a.title, ogType: "article",
    description: a.summary,
    schema: [{
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.summary,
      datePublished: a.date,
      inLanguage: "en-GB",
      articleSection: p.title,
      author: { "@type": "Organization", name: FIRM.name, ...(orgId && { "@id": orgId }) },
      publisher: { "@type": "Organization", name: FIRM.name, ...(siteUrl && { logo: { "@type": "ImageObject", url: abs("assets/img/brand/bab-logo.png") } }) },
      ...(siteUrl && { mainEntityOfPage: url, image: abs(`assets/img/photos/${p.image}-1600.webp`) }),
    }],
    body: `
  ${pageHeader(c, {
    crumbs: [["Insights", "insights/"], [a.title]],
    eyebrow: p.title,
    title: a.title,
    lead: a.summary,
    image: p.image,
    meta: `<time datetime="${a.date}">${fmtDate(a.date)}</time><span aria-hidden="true">·</span><span>${readingTime(a)}</span><span aria-hidden="true">·</span><span>${esc(FIRM.name)}</span>`,
  })}

  <div class="container">
    <div class="detail-layout">
      <article class="prose article">
        ${renderBody(a.body)}
        <p class="notice-box">This article is general information about the law in Ghana as at the date of publication. It is not legal advice and should not be relied on for any particular matter. Please <a href="${c.u("contact/")}">contact us</a> for advice on your circumstances.</p>
      </article>
      <aside class="sidebar">
        <div class="card">
          <h2 class="label">Speak to Our Lawyers</h2>
          <ul class="card-list">
            ${team.map((l) => `<li><a class="person-mini" href="${c.u(`our-lawyers/${l.slug}/`)}"><img src="${c.u(photos[l.slug].src)}" alt="" width="56" height="70" loading="lazy"><span><span class="person-mini__name">${esc(l.name)}</span><span class="person-mini__role">${esc(l.role)}</span></span></a></li>`).join("\n            ")}
          </ul>
        </div>
        <div class="card card--navy">
          <h2 class="label">${esc(p.title)}</h2>
          <h3>Need advice on this?</h3>
          <p>Tell us about your matter and we will arrange a consultation.</p>
          <a href="${c.u("contact/")}" class="btn btn--bronze btn--block">Request a Consultation</a>
        </div>
        <div class="card">
          <h2 class="label">Practice Area</h2>
          <ul class="card-list"><li><a href="${c.u(`practice-areas/${p.slug}/`)}">${esc(p.title)}</a></li></ul>
        </div>
      </aside>
    </div>
  </div>

  ${more.length ? `<section class="section section--ivory">
    <div class="container">
      <div class="section-head section-head--split">
        <div>
          <p class="eyebrow">Insights</p>
          <h2>More insights.</h2>
        </div>
        <a href="${c.u("insights/")}" class="link">All insights</a>
      </div>
      ${insightCards(c, more)}
    </div>
  </section>` : ""}`,
  };
}

const CV_MAX_MB = 5;

const vacancyCard = (v) => {
  const meta = [v.type, v.location, v.closes ? `Closes ${fmtDate(v.closes)}` : "Open until filled"].filter(Boolean);
  const list = (title, items) => items?.length ? `
            <h4>${esc(title)}</h4>
            <ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "";
  const details = list("Responsibilities", v.responsibilities) + list("Requirements", v.requirements);
  return `
        <article class="vacancy" id="role-${esc(v.slug)}">
          <div class="vacancy__head">
            <div>
              <h3 class="vacancy__title">${esc(v.title)}</h3>
              <p class="vacancy__meta">${meta.map(esc).join('<span aria-hidden="true"> · </span>')}</p>
            </div>
            <a class="btn btn--secondary vacancy__apply" href="#apply" data-position="${esc(v.title)}">Apply<span class="sr-only"> for ${esc(v.title)}</span></a>
          </div>
          ${v.summary ? `<p class="vacancy__summary">${esc(v.summary)}</p>` : ""}
          ${details ? `<details class="vacancy__details"><summary>Role details</summary><div>${details}
          </div></details>` : ""}
        </article>`;
};

function applicationForm(c) {
  const { provider, endpoint, attrs, hidden } = formWiring(c, { name: "application", thanks: "careers/thank-you/", subject: `Job application — ${FIRM.name}`, files: true });

  // Without a form backend a CV cannot be uploaded, so point applicants to email or the office instead.
  if (provider === "email" || provider === "none") {
    return `
        <div class="form-intro">
          <h2>How to apply</h2>
        </div>
        <p>${FIRM.email
          ? `Please email your CV and a short cover letter to <a href="mailto:${esc(FIRM.email)}?subject=${encodeURIComponent("Job application")}">${esc(FIRM.email)}</a>, stating the position you are applying for.`
          : `Please send your CV and a short cover letter to ${esc(FIRM.postal)}, or call the office on <a href="${FIRM.phoneHref}">${PHONE}</a> to ask how to apply.`}</p>`;
  }

  const positions = VACANCIES.length
    ? `<div class="field">
              <label for="a-position">Position <span class="req" aria-hidden="true">*</span></label>
              <select id="a-position" name="position" required>
                <option value="">Please select…</option>
                ${VACANCIES.map((v) => `<option>${esc(v.title)}</option>`).join("\n                ")}
                <option>Speculative application</option>
              </select>
              <span class="field-error">Please select a position.</span>
            </div>`
    : `<input type="hidden" name="position" value="Speculative application">`;

  return `
        <div class="form-intro">
          <h2>${VACANCIES.length ? "Apply online" : "Send a speculative application"}</h2>
          <p class="muted">Fields marked <span class="req">*</span> are required.</p>
        </div>

        <div id="application-status" class="form-status" role="status" aria-live="polite"></div>

        <form class="form" id="application-form" ${attrs} data-status="application-status" data-noun="application" data-provider="${provider}" data-endpoint="${esc(endpoint)}" data-phone="${esc(FIRM.phone)}" data-phone-href="${esc(FIRM.phoneHref)}">
          ${hidden}
          ${honeypot()}
          <div class="field">
            <label for="a-name">Full name <span class="req" aria-hidden="true">*</span></label>
            <input type="text" id="a-name" name="name" autocomplete="name" required maxlength="120">
            <span class="field-error">Please enter your full name.</span>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="a-email">Email address <span class="req" aria-hidden="true">*</span></label>
              <input type="email" id="a-email" name="email" autocomplete="email" required maxlength="160">
              <span class="field-error">Please enter a valid email address.</span>
            </div>
            <div class="field">
              <label for="a-phone">Telephone <span class="req" aria-hidden="true">*</span></label>
              <input type="tel" id="a-phone" name="phone" autocomplete="tel" required maxlength="40">
              <span class="field-error">Please enter a telephone number.</span>
            </div>
          </div>
          ${VACANCIES.length ? `<div class="field-row">
            ${positions}` : positions}
            <div class="field">
              <label for="a-type">I am applying as <span class="req" aria-hidden="true">*</span></label>
              <select id="a-type" name="applicant_type" required>
                <option value="">Please select…</option>
                ${APPLICANT_TYPES.map((t) => `<option>${esc(t)}</option>`).join("\n                ")}
              </select>
              <span class="field-error">Please select one.</span>
            </div>
          ${VACANCIES.length ? `</div>` : ""}
          <div class="field">
            <label for="a-interest">Practice area of interest <span class="optional">(optional)</span></label>
            <select id="a-interest" name="practice_interest">
              <option value="">No preference</option>
              ${PRACTICE_AREAS.map((p) => `<option>${esc(p.title)}</option>`).join("\n              ")}
            </select>
          </div>
          <div class="field">
            <label for="a-cv">CV <span class="req" aria-hidden="true">*</span></label>
            <input type="file" id="a-cv" name="cv" required accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-max-mb="${CV_MAX_MB}" aria-describedby="a-cv-hint">
            <span class="field-hint" id="a-cv-hint">PDF or Word document, up to ${CV_MAX_MB} MB.</span>
            <span class="field-error" data-msg-type="Please upload your CV as a PDF or Word document." data-msg-size="Your CV must be ${CV_MAX_MB} MB or smaller.">Please attach your CV.</span>
          </div>
          <div class="field">
            <label for="a-letter">Cover letter <span class="req" aria-hidden="true">*</span></label>
            <textarea id="a-letter" name="cover_letter" required maxlength="6000" placeholder="Tell us about yourself, the work that interests you and why you would like to join the firm."></textarea>
            <span class="field-error">Please write a short cover letter.</span>
          </div>
          <div class="field">
            <div class="checkbox-row">
              <input type="checkbox" id="a-consent" name="consent" value="yes" required>
              <label for="a-consent">I agree to ${esc(FIRM.name)} using the information in my application to assess it and to contact me about suitable roles, as described in the <a href="${c.u("privacy-policy/")}">Privacy Policy</a>.</label>
            </div>
            <span class="field-error">Please confirm to continue.</span>
          </div>
          <div>
            <button type="submit" class="btn btn--primary">Submit Application</button>
          </div>
        </form>`;
}

function pageCareers(c) {
  return {
    url: "careers/", section: "careers", title: "Careers",
    description: `Careers at ${FIRM.name}, a Ghanaian law partnership in Adenta, Accra. See current vacancies and apply online.`,
    body: `
  ${pageHeader(c, {
    crumbs: [["Careers"]],
    eyebrow: "Careers",
    title: "Build your career with us.",
    lead: `${FIRM.name} is a modern Ghanaian law partnership built on precision, strategy and professional excellence. We welcome applications from people who share those standards.`,
    image: "school-of-law",
  })}

  <section class="section">
    <div class="container">
      <div class="intro">
        <div class="intro__body">
          <p class="eyebrow">Working With Us</p>
          <h2>A team of diverse professional backgrounds.</h2>
          <p class="lead">Many of our lawyers came to legal practice with substantial careers behind them, and we value what people bring from beyond the law.</p>
          <p>Among our team are a chartered quantity surveyor, a former lead auditor, a certified mediator, and lawyers with senior experience at the Ministry of Foreign Affairs and the Electoral Commission of Ghana. That range of experience shapes how we advise our clients.</p>
          <p>As a full-service corporate and litigation practice, our work spans corporate transactions, infrastructure and construction, real estate, governance, environmental regulation, labour relations, technology law and litigation.</p>
          <a href="${c.u("our-lawyers/")}" class="link">Meet our lawyers</a>
        </div>
        <div class="intro__media">
          <figure>${photo(c, "law-courts-street", { sizes: "(min-width: 900px) 45vw, 100vw" })}</figure>
          <div class="intro__badge"><strong>${PRACTICE_AREAS.length} practice areas</strong><span>Adenta, Accra</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--ivory">
    <div class="container">
      ${sectionHead("What We Value", "The standards we work to.", "The principles behind our client work apply to everyone who joins the firm.")}
      ${principlesGrid()}
    </div>
  </section>

  <section class="section" id="vacancies">
    <div class="container">
      ${sectionHead("Current Opportunities", VACANCIES.length ? "Open positions." : "No advertised vacancies at present.")}
      ${VACANCIES.length
        ? `<div class="vacancies">${VACANCIES.map(vacancyCard).join("")}
      </div>`
        : `<div class="vacancies-empty">
        <p>We do not have any advertised vacancies right now, but you are welcome to send a speculative application using the form below. If a suitable role arises, we will be in touch.</p>
        <a href="#apply" class="link">Send a speculative application</a>
      </div>`}

      <div class="form-layout form-layout--flush" id="apply">
        <div>${applicationForm(c)}
        </div>

        <aside class="contact-aside">
          <div class="info-block">
            <h3 class="label">What to include</h3>
            <ul class="rule-list">
              <li>Your CV, as a PDF or Word document</li>
              <li>A cover letter telling us about yourself and the work that interests you</li>
              <li>The position you are applying for, if it is an advertised role</li>
            </ul>
          </div>
          <div class="info-block">
            <h3 class="label">Your information</h3>
            <p>We use the details in your application only for recruitment. Our <a href="${c.u("privacy-policy/")}">Privacy Policy</a> explains how we handle and store applications.</p>
          </div>
          <div class="info-block">
            <h3 class="label">Questions</h3>
            <p>For questions about working at the firm, call the office on <a href="${FIRM.phoneHref}">${PHONE}</a>${FIRM.email ? ` or email <a href="mailto:${esc(FIRM.email)}">${esc(FIRM.email)}</a>` : ""}.</p>
          </div>
        </aside>
      </div>
    </div>
  </section>`,
  };
}

function pageApplicationThanks(c) {
  return {
    url: "careers/thank-you/", section: "careers", title: "Application Sent", noindex: true,
    description: `Thank you for applying to ${FIRM.name}. Your application has been sent.`,
    body: `
  <section class="error-page">
    <p class="eyebrow">Application sent</p>
    <h1>Thank you for your application.</h1>
    <p class="lead">Your application has been sent to the firm. We will review it and contact you if there is a suitable opportunity.</p>
    <div class="error-page__actions">
      <a href="${c.u()}" class="btn btn--bronze">Return to the homepage</a>
      <a href="${c.u("the-firm/")}" class="btn btn--outline-light">About the firm</a>
    </div>
  </section>`,
  };
}

function pageContact(c) {
  const { provider, endpoint, attrs: formAttrs, hidden: hiddenFields } = formWiring(c, { name: "enquiry", thanks: "contact/thank-you/", subject: `Website enquiry — ${FIRM.name}` });
  return {
    url: "contact/", section: "contact", title: "Contact",
    description: `Contact ${FIRM.name} at ${fullAddress}. Call ${FIRM.phone} or send an enquiry online to request a consultation.`,
    schema: [orgSchema()],
    body: `
  ${pageHeader(c, {
    crumbs: [["Contact"]],
    eyebrow: "Contact",
    title: "Request a consultation.",
    lead: "Tell us briefly about your matter and a member of our team will be in touch. You can also call the office directly.",
    image: "accra-tower",
  })}

  <div class="container">
    <div class="form-layout">
      <div>
        <div class="form-intro">
          <h2>Send an enquiry</h2>
          <p class="muted">Fields marked <span class="req">*</span> are required.</p>
        </div>

        <p class="notice-box form-note">Please do not include confidential or sensitive details in this form. Sending an enquiry does not create a lawyer–client relationship; we will first need to check for conflicts of interest.</p>

        <div id="form-status" class="form-status" role="status" aria-live="polite"></div>

        <form class="form" id="enquiry-form" ${formAttrs} data-status="form-status" data-provider="${provider}" data-endpoint="${esc(endpoint)}" data-email="${esc(FIRM.email)}" data-phone="${esc(FIRM.phone)}" data-phone-href="${esc(FIRM.phoneHref)}">
          ${hiddenFields}
          ${honeypot()}
          <div class="field">
            <label for="f-name">Full name <span class="req" aria-hidden="true">*</span></label>
            <input type="text" id="f-name" name="name" autocomplete="name" required maxlength="120">
            <span class="field-error">Please enter your full name.</span>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="f-email">Email address <span class="req" aria-hidden="true">*</span></label>
              <input type="email" id="f-email" name="email" autocomplete="email" required maxlength="160">
              <span class="field-error">Please enter a valid email address.</span>
            </div>
            <div class="field">
              <label for="f-phone">Telephone <span class="optional">(optional)</span></label>
              <input type="tel" id="f-phone" name="phone" autocomplete="tel" maxlength="40">
            </div>
          </div>
          <div class="field">
            <label for="f-org">Organisation <span class="optional">(optional)</span></label>
            <input type="text" id="f-org" name="organisation" autocomplete="organization" maxlength="160">
          </div>
          <div class="field-row">
            <div class="field">
              <label for="f-area">Area of law <span class="req" aria-hidden="true">*</span></label>
              <select id="f-area" name="practice_area" required>
                <option value="">Please select…</option>
                ${PRACTICE_AREAS.map((p) => `<option>${esc(p.title)}</option>`).join("\n                ")}
                <option>Not sure / Other</option>
              </select>
              <span class="field-error">Please select an area of law.</span>
            </div>
            <div class="field">
              <label for="f-method">Preferred contact method <span class="req" aria-hidden="true">*</span></label>
              <select id="f-method" name="contact_method" required>
                <option value="">Please select…</option>
                <option>Email</option>
                <option>Telephone</option>
              </select>
              <span class="field-error">Please select how we should contact you.</span>
            </div>
          </div>
          <div class="field">
            <label for="f-message">Brief description of your matter <span class="req" aria-hidden="true">*</span></label>
            <textarea id="f-message" name="message" required maxlength="4000" placeholder="A short summary is enough — for example the type of matter, the parties involved and any deadlines."></textarea>
            <span class="field-error">Please give a brief description.</span>
          </div>
          <div class="field">
            <div class="checkbox-row">
              <input type="checkbox" id="f-consent" name="consent" value="yes" required>
              <label for="f-consent">I understand that this enquiry does not create a lawyer–client relationship, and I agree to ${esc(FIRM.name)} using these details to respond, as described in the <a href="${c.u("privacy-policy/")}">Privacy Policy</a>.</label>
            </div>
            <span class="field-error">Please confirm to continue.</span>
          </div>
          <div>
            <button type="submit" class="btn btn--primary">Send Enquiry</button>
          </div>
        </form>
      </div>

      <aside class="contact-aside">
        ${contactBlocks()}
        <div class="info-block">
          <h3 class="label">Find Us</h3>
          ${mapFrame()}
          <a href="${directionsUrl}" target="_blank" rel="noopener" class="link">Get directions<span class="sr-only"> (opens Google Maps in a new tab)</span></a>
        </div>
      </aside>
    </div>
  </div>`,
  };
}

function pagePrivacy(c) {
  const contact = FIRM.email
    ? `by email at <a href="mailto:${esc(FIRM.email)}">${esc(FIRM.email)}</a>, by telephone on <a href="${FIRM.phoneHref}">${PHONE}</a>, or by post at ${esc(FIRM.postal)}`
    : `by telephone on <a href="${FIRM.phoneHref}">${PHONE}</a> or by post at ${esc(FIRM.postal)}`;
  return {
    url: "privacy-policy/", section: null, title: "Privacy Policy",
    description: `How ${FIRM.name} collects, uses and protects personal information submitted through this website.`,
    body: `
  ${pageHeader(c, { crumbs: [["Privacy Policy"]], title: "Privacy Policy", lead: `Last updated ${LEGAL_UPDATED}.` })}
  <div class="container">
    <div class="detail-layout detail-layout--single">
      <div class="prose">
        <p>${esc(FIRM.name)} ("the firm", "we", "us") respects your privacy. This policy explains what personal information we collect through this website, how we use it, and the rights you have under the Data Protection Act, 2012 (Act 843) of Ghana.</p>

        <h2>Who we are</h2>
        <p>${esc(FIRM.name)} is a law firm with offices at ${esc(fullAddress)}. We are responsible for the personal information collected through this website. You can contact us ${contact}.</p>

        <h2>Information we collect</h2>
        <p>If you send an enquiry through our contact form, we collect the information you provide: your name, email address, and, if you choose to give them, your telephone number, organisation, the area of law your enquiry concerns and a description of your matter.</p>
        <p>If you apply for a position through our careers page, we collect the information in your application: your name, email address, telephone number, the position and type of role you are applying for, any practice area of interest, your cover letter and the CV you upload.</p>
        <p>We do not use analytics or advertising cookies on this website, and the site itself does not set cookies. Our web host may keep standard server logs (such as IP addresses and pages requested) for security and to keep the site running.</p>

        <h2>Third-party services</h2>
        <ul>
          ${formProvider() === "netlify" ? `<li><strong>Hosting and form delivery.</strong> This website is hosted by Netlify, Inc., which also receives enquiries and job applications (including uploaded CVs) submitted through our forms and passes them to us. Netlify may process this information on servers outside Ghana.</li>` : ""}
          ${formProvider() === "endpoint" ? `<li><strong>Form delivery.</strong> Enquiries and job applications are delivered to us through a form-processing provider acting on our behalf, which handles your information only to pass it to us.</li>` : ""}
          <li><strong>Maps.</strong> Our location map is provided by Google Maps. Google may set cookies and collect usage information when the map loads.</li>
        </ul>
        <p>These providers process information under their own privacy policies.</p>

        <h2>How we use your information</h2>
        <p>We use the information you submit only to respond to your enquiry, to check for conflicts of interest before we agree to act, and, if you become a client, to open and manage your matter. We do not sell your information or use it for marketing without your consent.</p>
        <p>We use job applications only to assess your suitability for the position you applied for or, for a speculative application, for suitable roles that arise, and to contact you about your application.</p>

        <h2>Confidentiality of enquiries</h2>
        <p>Please do not send confidential or sensitive information through this website. An enquiry does not create a lawyer–client relationship, and we may be unable to act for you if we have a conflict of interest. Information you send before we have agreed to act may not be protected by legal professional privilege.</p>

        <h2>Sharing your information</h2>
        <p>We share personal information only with service providers who help us operate this website and our practice, where required by law or a court, or with your consent.</p>

        <h2>How long we keep it</h2>
        <p>Enquiries that do not lead to an engagement are kept only for as long as needed to respond and to keep a record of conflict checks. If you become a client, your information is kept in line with our professional and legal record-keeping obligations.</p>
        <p>Job applications are kept only for as long as needed to complete the recruitment process or, for speculative applications, to consider you for suitable roles. You can ask us to delete your application at any time.</p>

        <h2>Security</h2>
        <p>We take reasonable technical and organisational measures to protect personal information. No method of transmission over the internet is completely secure, which is another reason not to send confidential details through the website.</p>

        <h2>Your rights</h2>
        <p>Under the Data Protection Act, 2012 (Act 843) you may ask to access the personal information we hold about you, ask us to correct or delete it, and object to its processing. To make a request, contact us ${contact}. If you are not satisfied with our response, you may complain to the Data Protection Commission of Ghana.</p>

        <h2>Changes to this policy</h2>
        <p>We may update this policy from time to time. The date at the top of the page shows when it was last revised.</p>
      </div>
    </div>
  </div>`,
  };
}

function pageLegal(c) {
  return {
    url: "legal-notice/", section: null, title: "Legal Notice",
    description: `Legal notice and terms of use for the ${FIRM.name} website.`,
    body: `
  ${pageHeader(c, { crumbs: [["Legal Notice"]], title: "Legal Notice", lead: `Terms of use for this website. Last updated ${LEGAL_UPDATED}.` })}
  <div class="container">
    <div class="detail-layout detail-layout--single">
      <div class="prose">
        <p>This website is operated by ${esc(FIRM.name)}, ${esc(fullAddress)} (${esc(FIRM.postal)}). By using the website you accept these terms.</p>

        <h2>No legal advice</h2>
        <p>The content of this website is provided for general information only. It does not constitute legal advice and should not be relied upon as a substitute for advice on your specific circumstances. Laws change, and the information on this site may not reflect the most recent developments.</p>

        <h2>No lawyer–client relationship</h2>
        <p>Using this website, or contacting us through it, does not create a lawyer–client relationship. A lawyer–client relationship is formed only when the firm has confirmed that it can act for you and has agreed the terms of engagement with you.</p>

        <h2>Unsolicited information</h2>
        <p>Please do not send us confidential information until we have confirmed that we can act for you. Information sent to us before that point may not be treated as confidential or privileged, and its receipt will not prevent us from acting for another party.</p>

        <h2>Professional profiles</h2>
        <p>Descriptions of our lawyers' experience are provided for information. Past experience does not guarantee a similar outcome in any future matter.</p>

        <h2>External links</h2>
        <p>Links to third-party websites, including Google Maps, are provided for convenience. We are not responsible for the content or practices of those websites.</p>

        <h2>Intellectual property</h2>
        <p>The content and design of this website belong to ${esc(FIRM.name)} unless stated otherwise. You may view and print pages for personal, non-commercial use, but you may not reproduce or republish them without our written permission.</p>

        <h2>Liability</h2>
        <p>While we take care to keep this website accurate and available, we make no warranty that it is complete, current or free of errors, and to the extent permitted by law we accept no liability for loss arising from reliance on its content.</p>

        <h2>Governing law</h2>
        <p>These terms are governed by the laws of the Republic of Ghana, and the courts of Ghana have jurisdiction over any dispute arising from them.</p>

        <h2>Privacy</h2>
        <p>Our <a href="${c.u("privacy-policy/")}">Privacy Policy</a> explains how we handle personal information submitted through this website.</p>

        <h2>Photography</h2>
        <p>Photographs are from Wikimedia Commons and Unsplash and are used under the licences below, with thanks to the photographers. The copies on this website have been cropped and resized; those under a Creative Commons ShareAlike licence are shared under the same licence.</p>
        <ul>
          ${Object.values(PHOTOS).map((ph) => `<li>${esc(ph.subject)}: <a href="${esc(ph.source)}" rel="noopener">${esc(ph.credit)}</a>, <a href="${esc(ph.license[1])}" rel="noopener">${esc(ph.license[0])}</a></li>`).join("\n          ")}
        </ul>
      </div>
    </div>
  </div>`,
  };
}

function page404(c) {
  return {
    url: null, section: null, title: "Page Not Found", noindex: true,
    description: `The page you were looking for on the ${FIRM.name} website could not be found. Return to the homepage or contact our office.`,
    body: `
  <section class="error-page">
    <p class="eyebrow">Error 404</p>
    <h1>Page not found</h1>
    <p class="lead">The page you are looking for may have moved or no longer exists.</p>
    <div class="error-page__actions">
      <a href="${c.u()}" class="btn btn--bronze">Go to the homepage</a>
      <a href="${c.u("contact/")}" class="btn btn--outline-light">Contact us</a>
    </div>
  </section>`,
  };
}

function pageThanks(c) {
  return {
    url: "contact/thank-you/", section: "contact", title: "Enquiry Sent", noindex: true,
    description: `Thank you for contacting ${FIRM.name}. Your enquiry has been sent and a member of our team will respond as soon as possible.`,
    body: `
  <section class="error-page">
    <p class="eyebrow">Enquiry sent</p>
    <h1>Thank you for contacting us.</h1>
    <p class="lead">Your enquiry has been sent. A member of our team will respond as soon as possible, usually within one working day. If your matter is urgent, please call <a class="nowrap" href="${FIRM.phoneHref}">${PHONE}</a>.</p>
    <div class="error-page__actions">
      <a href="${c.u()}" class="btn btn--bronze">Return to the homepage</a>
      <a href="${c.u("practice-areas/")}" class="btn btn--outline-light">Our practice areas</a>
    </div>
  </section>`,
  };
}

/* Security headers. The CSP allows only this site's own files, the one inline bootstrap
   script (by hash), the Google Maps embed, and whatever the enquiry form posts to. */
function securityHeaders() {
  const inlineHash = crypto.createHash("sha256").update(INLINE_JS).digest("base64");
  const provider = formProvider();
  const endpointOrigin = provider === "endpoint" ? new URL(SITE.formEndpoint).origin : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'sha256-${inlineHash}'`,
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' data:",
    "frame-src https://www.google.com https://maps.google.com",
    `connect-src 'self'${endpointOrigin ? " " + endpointOrigin : ""}`,
    `form-action 'self'${endpointOrigin ? " " + endpointOrigin : ""}${provider === "email" ? " mailto:" : ""}`,
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  };
}

function writeHeaders() {
  const h = securityHeaders();
  // Netlify (and Cloudflare Pages) read public/_headers
  const lines = ["/*", ...Object.entries(h).map(([k, v]) => `  ${k}: ${v}`), "", "/assets/fonts/*", "  Cache-Control: public, max-age=31536000, immutable", ""];
  write("_headers", lines.join("\n"));
  // Apache reads .htaccess (copied from src/static); append the same headers
  const ht = path.join(OUT, ".htaccess");
  if (fs.existsSync(ht)) {
    const block = ["", "<IfModule mod_headers.c>", ...Object.entries(h).map(([k, v]) => `  Header always set ${k} "${v}"`), "</IfModule>", ""].join("\n");
    fs.appendFileSync(ht, block);
  }
}

/* ------------------------------------------------------------------ build */
function write(rel, html) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function render(urlPath, fn, ...args) {
  const depth = urlPath ? urlPath.split("/").filter(Boolean).length : 0;
  const c = makeCtx(depth);
  const page = fn(c, ...args);
  write(path.join(urlPath, "index.html"), layout(c, page));
  return page;
}

function build() {
  assertData();
  assertPhotos();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.cpSync(STATIC, OUT, { recursive: true, filter: (src) => !path.basename(src).startsWith(".DS_") });
  fs.appendFileSync(path.join(OUT, "assets/css/site.css"), photoCss());
  CSS_V = hash(path.join(OUT, "assets/css/site.css"));
  JS_V = hash(path.join(OUT, "assets/js/site.js"));
  LOGO_V = hash(path.join(OUT, "assets/img/logo.svg"));
  resolvePhotos();

  const pages = [];
  pages.push(render("", pageHome));
  pages.push(render("the-firm/", pageFirm));
  pages.push(render("practice-areas/", pagePracticeIndex));
  PRACTICE_AREAS.forEach((p, i) => pages.push(render(`practice-areas/${p.slug}/`, pagePractice, p, i)));
  pages.push(render("our-lawyers/", pageLawyersIndex));
  LAWYERS.forEach((l, i) => pages.push(render(`our-lawyers/${l.slug}/`, pageLawyer, l, i)));
  if (INSIGHTS.length) {
    pages.push(render("insights/", pageInsightsIndex));
    INSIGHTS.forEach((a) => pages.push(render(`insights/${a.slug}/`, pageInsight, a)));
  }
  pages.push(render("careers/", pageCareers));
  pages.push(render("careers/thank-you/", pageApplicationThanks));
  pages.push(render("contact/", pageContact));
  pages.push(render("privacy-policy/", pagePrivacy));
  pages.push(render("legal-notice/", pageLegal));
  pages.push(render("contact/thank-you/", pageThanks));

  // 404 is served from arbitrary URLs, so it uses root-relative links.
  const c404 = makeCtx(SITE.basePath.endsWith("/") ? SITE.basePath : SITE.basePath + "/");
  write("404.html", layout(c404, page404(c404)));

  // robots.txt + sitemap.xml
  let robots = "User-agent: *\nAllow: /\n";
  if (siteUrl) {
    const urls = pages.filter((p) => p.url !== null && !p.noindex).map((p) => `  <url><loc>${abs(p.url)}</loc><lastmod>${TODAY}</lastmod></url>`);
    write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
    robots += `\nSitemap: ${siteUrl}/sitemap.xml\n`;
  }
  write("robots.txt", robots);
  write("site.webmanifest", JSON.stringify({
    name: FIRM.name, short_name: "Bani-Affel Biney", start_url: SITE.basePath, display: "browser",
    background_color: "#111111", theme_color: SITE.themeColor,
    icons: [
      { src: "assets/img/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "assets/img/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }, null, 2) + "\n");
  writeHeaders();

  console.log(`Built ${pages.length + 1} pages into public/`);
  const warnings = [];
  if (!siteUrl) warnings.push("No site URL (SITE.url empty and not building on Netlify): canonical URLs, social previews and sitemap.xml are disabled for this build.");
  if (!FIRM.email) warnings.push("FIRM.email is empty: no email address is shown on the site.");
  const provider = formProvider();
  if (provider === "netlify") warnings.push("Forms use Netlify Forms: in Netlify, add an email notification for both the \"enquiry\" and \"application\" forms (Site configuration → Forms → Form notifications) so they reach the firm.");
  if (provider === "endpoint") warnings.push("Job applications include a CV upload: check that the form endpoint accepts file uploads (on Formspree this needs a paid plan).");
  if (!VACANCIES.length) warnings.push("No vacancies listed (src/data/careers.mjs): the careers page invites speculative applications only.");
  if (provider === "email") warnings.push("Enquiry form opens the visitor's email app (no form backend configured).");
  if (provider === "none") warnings.push("No working enquiry-form delivery: set SITE.formProvider to \"netlify\", or set SITE.formEndpoint or FIRM.email.");
  const unreviewed = INSIGHTS.filter((a) => !a.reviewedBy).map((a) => a.slug);
  if (unreviewed.length) warnings.push(`Insights awaiting partner review (set reviewedBy in src/data/insights.mjs): ${unreviewed.join(", ")}`);
  const missing = LAWYERS.filter((l) => !photos[l.slug].real).map((l) => l.slug);
  if (missing.length) warnings.push(`No photo yet for: ${missing.join(", ")} (monograms used).`);
  if (warnings.length) console.log("\nBefore launch:\n  - " + warnings.join("\n  - "));
}

build();
