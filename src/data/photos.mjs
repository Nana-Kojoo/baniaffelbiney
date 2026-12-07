/* Photography used on the site. Each key maps to two files in src/static/assets/img/photos:
   <key>-800.webp and <key>-1600.webp (the home-page hero, independence-arch, also has -2400).

   The courts, the coat of arms and the other Ghanaian landmarks come from Wikimedia Commons. Most are
   licensed CC BY-SA, which requires the credit and licence link shown on the Legal Notice page: keep
   `credit`, `source` and `license` accurate. The resized copies on this site are shared under the same licence.
   To use the firm's own photography instead, overwrite both files with the same names and update the entry.

   `position` (optional) sets the CSS object-position used when a photo is cropped to fit a frame. */

const CC_BY_SA_4 = ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"];
const CC_BY_SA_3 = ["CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"];
const CC_BY_SA_2 = ["CC BY-SA 2.0", "https://creativecommons.org/licenses/by-sa/2.0/"];
const UNSPLASH = ["Unsplash License", "https://unsplash.com/license"];
const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const PHOTOS = {
  "palace-of-justice":    { subject: "Supreme Court of Ghana, Accra", credit: "Rjruiziii", source: commons("Palace_of_Justice,_Accra,_Ghana.JPG"), license: CC_BY_SA_3, position: "60% 50%" },
  "supreme-court-aerial": { subject: "Supreme Court of Ghana from above", credit: "Guido Sohne", source: commons("Supreme_Court_of_Ghana.jpg"), license: CC_BY_SA_2 },
  "supreme-court-gate":   { subject: "Supreme Court of Ghana, Accra", credit: "Shahadusadik", source: commons("The_supreme_court_of_Ghana_1.jpg"), license: CC_BY_SA_4, position: "75% 50%" },
  "judicial-service":     { subject: "Judicial Service of Ghana sign at the Supreme Court and Court of Appeal", credit: "Matti Blume", source: commons("Supreme_Court,_Accra_(IMG_20230201_140723_1).jpg"), license: CC_BY_SA_4, position: "100% 40%" },
  "law-courts":           { subject: "Law Courts Complex (High Court), Accra", credit: "Amuzujoe", source: commons("Law_Courts_Complex_Ghana.jpg"), license: CC_BY_SA_4, position: "45% 50%" },
  "law-courts-street":    { subject: "Law Courts Complex, Accra", credit: "Fquasie", source: commons("Law_Court_Complex_in_Ghana.jpg"), license: CC_BY_SA_4 },
  "high-court-wa":        { subject: "High Court, Wa", credit: "Cornelius Agordome", source: commons("A_high_court_at_Wa.jpg"), license: CC_BY_SA_4, position: "30% 50%" },
  "coat-of-arms":         { subject: "Coat of arms of Ghana, Cape Coast Castle", credit: "Monocletophat123", source: commons("Ghana_Coat_of_Arms_at_Cape_Coast_Castle.JPG"), license: CC_BY_SA_3 },
  "school-of-law":        { subject: "Ghana School of Law, Accra", credit: "Fquasie", source: commons("Ghana_School_of_Law.jpg"), license: CC_BY_SA_4, position: "62% 50%" },
  "accra-skyline":        { subject: "Airport City, Accra", credit: "Synth85", source: commons("Accra_Skyline_-_Ghana.jpg"), license: CC_BY_SA_4 },
  "construction":         { subject: "Building under construction, Accra", credit: "Kwameghana", source: commons("A_modern_building_under_construction.jpg"), license: CC_BY_SA_4 },
  "bank-of-ghana":        { subject: "Bank of Ghana, High Street, Accra", credit: "Natsubee", source: commons("Bank_of_Ghana_High_Street.jpg"), license: CC_BY_SA_3, position: "65% 50%" },
  "parliament":           { subject: "Old Parliament House, Accra", credit: "Amuzujoe", source: commons("Old_Parliament_House_of_Ghana_01.jpg"), license: CC_BY_SA_4, position: "62% 50%" },
  "independence-arch":    { subject: "Independence Arch, Black Star Square, Accra", credit: "Ifeoluwa B.", source: "https://unsplash.com/photos/-CgUhaShACE", license: UNSPLASH },
  "accra-tower":          { subject: "Office tower, Accra", credit: "Maxx Sas", source: "https://unsplash.com/photos/R6UIIE5TuNs", license: UNSPLASH },
  "environment":          { subject: "Forest river, Ghana", credit: "Ato Aikins", source: "https://unsplash.com/photos/Mw6MYQaB0L4", license: UNSPLASH },
};
