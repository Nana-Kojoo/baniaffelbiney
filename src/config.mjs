/* =====================================================================
   SITE CONFIGURATION
   Edit these values, then run `npm run build`.
   ===================================================================== */

export const FIRM = {
  name: "Bani-Affel Biney & Partners",
  descriptor: "Barristers & Solicitors",
  city: "Accra, Ghana",

  phone: "+233 30 394 1154",
  phoneHref: "tel:+233303941154",

  // TODO before launch: the firm's enquiries email (e.g. info@yourdomain.com).
  // Leave empty to hide email everywhere on the site.
  email: "",

  address: {
    street: "3rd Floor, Oswald House",
    locality: "Adenta",
    city: "Accra",
    country: "Ghana",
    countryCode: "GH",
  },
  postal: "P. O. Box AT 745, Accra, Ghana",

  // Office hours. Leave the list empty to hide them, or add entries such as
  // { days: "Monday – Friday", hours: "8:00 AM – 5:00 PM" }.
  hours: [],

  map: {
    query: "Oswald House, Adenta, Accra, Ghana",
  },
};

export const SITE = {
  // The live address with no trailing slash, e.g. "https://www.baniaffelbiney.com".
  // Enables canonical URLs, social-sharing previews, structured data URLs and sitemap.xml.
  // On Netlify this can stay empty: the site's Netlify address (process.env.URL) is used automatically,
  // and it switches to the custom domain once one is set as the primary domain in Netlify.
  url: "",

  // Folder the site is served from. "/" for a domain root; "/repo-name/" for a GitHub Pages project site.
  basePath: "/",

  // How the enquiry form is delivered:
  //   "netlify"  – Netlify Forms (default). Submissions appear under Site → Forms in Netlify;
  //                add an email notification there (Forms → Form notifications) to receive them by email.
  //   "endpoint" – POST to `formEndpoint` (e.g. Formspree "https://formspree.io/f/xxxxxxx").
  //   "email"    – no backend; opens the visitor's email app addressed to FIRM.email.
  formProvider: "netlify",
  formEndpoint: "",

  locale: "en_GB",
  themeColor: "#111111",
};
