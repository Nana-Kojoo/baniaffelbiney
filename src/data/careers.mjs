/* Advertised vacancies, shown on /careers/ in this order. Only list roles the firm has approved.

   While the list is empty, the page says there are no advertised vacancies and invites
   speculative applications. Each vacancy appears in the application form's "Position" list.

   Format:
   {
     slug: "associate-corporate",          // unique, lowercase, hyphens
     title: "Associate, Corporate & Commercial",
     type: "Full-time",                     // e.g. Full-time, Pupillage, Internship, National Service
     location: "Adenta, Accra",
     closes: "2026-12-15",                  // optional closing date (YYYY-MM-DD); omitted = open until filled
     summary: "One or two sentences on the role.",
     responsibilities: ["…", "…"],          // optional
     requirements: ["…", "…"],              // optional
   }

   Vacancies whose closing date has passed are left off the page automatically at build time. */

export const VACANCIES = [];

/* Options in the "I am applying as" list of the application form. */
export const APPLICANT_TYPES = [
  "Qualified lawyer",
  "Pupil (newly called to the Bar)",
  "Law student or graduate",
  "Intern (internship placement)",
  "National Service personnel",
  "Administrative or support staff",
  "Other",
];
