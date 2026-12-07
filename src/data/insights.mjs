/* Insights: articles published by the firm.

   Each article:
     slug         URL: /insights/<slug>/
     title, summary
     practice     practice-area slug (sets the category label, the photo and the "key contacts")
     date         publication date, YYYY-MM-DD
     reviewedBy   name of the partner who approved the article. While empty, `npm run build`
                  prints a reminder. These articles were drafted for the firm and must be
                  checked by a partner before launch.
     body         blocks, in order:
                    "text"            a paragraph
                    "## Heading"      a sub-heading
                    ["a", "b", ...]   a bulleted list

   Articles are general information, not legal advice; every article page says so. */

export const INSIGHTS = [
  {
    slug: "buying-land-in-ghana-due-diligence",
    title: "Buying land in Ghana: the checks to make before you pay",
    summary: "Most land disputes start with a purchase that skipped a step. These are the checks a buyer should complete before any money changes hands.",
    practice: "real-estate-construction",
    date: "2026-11-08",
    reviewedBy: "",
    body: [
      "Land is often the largest investment an individual or a business makes, and in Ghana it is also one of the most frequently litigated. Many of those disputes begin the same way: money was paid before the buyer had confirmed who owned the land, whether it was already encumbered, or whether the seller had authority to sell it. Careful due diligence before payment is the most effective protection a buyer has.",
      "## 1. Establish who owns the land",
      "Land in Ghana may be held by the State, by stools and skins, by families or clans, or by individuals. The person offering the land must be able to show that they own it, or that they have authority to sell on behalf of the owner. Where land is family or stool land, the consent of the appropriate head of family or occupant of the stool, and in some cases the principal members, is usually required for a valid grant.",
      "## 2. Conduct an official search",
      "An official search at the Lands Commission shows what is recorded against the land: who holds registered title, whether there are existing leases, mortgages or caveats, and whether the land falls within an area acquired by the State. The search should be based on an accurate site plan, and its results should be read alongside the seller's documents, not instead of them.",
      "## 3. Inspect the land and speak to the neighbours",
      "A physical inspection confirms that the land on the plan is the land on the ground, and reveals occupants, structures, boundary pillars or works that the documents do not mention. Neighbours and local leaders can often say whether the land has been sold before or is the subject of a dispute.",
      "## 4. Check for disputes and litigation",
      "Land that is the subject of a pending court case may be tied up for years. Enquiries should be made about any litigation affecting the land or the seller's title before the purchase proceeds.",
      "## 5. Confirm what you may build",
      "Zoning and planning requirements determine how land may be used. A buyer who intends to build should confirm with the relevant Metropolitan, Municipal or District Assembly that the intended use is permitted and that a building permit can be obtained.",
      "## 6. Document and register the transaction",
      "The sale should be recorded in a properly drafted and executed instrument, stamped, and registered with the Lands Commission. Registration protects the buyer's interest against later claims, and the Land Act, 2020 (Act 1036) places significant weight on it.",
      "## A practical checklist",
      [
        "Do not pay the full price, or a large deposit, before the searches are complete.",
        "Obtain and verify the seller's title documents and an accurate site plan.",
        "Confirm the seller's capacity to sell, including any required family or stool consents.",
        "Conduct an official search at the Lands Commission.",
        "Inspect the land and enquire locally about prior sales and disputes.",
        "Confirm planning and permit requirements for your intended use.",
        "Have the conveyance drafted, executed, stamped and registered.",
      ],
      "Each transaction has its own facts, and the steps that matter most will depend on the type of land and the documents available. Speaking to a lawyer before committing funds is far less costly than resolving a dispute afterwards.",
    ],
  },
  {
    slug: "data-protection-in-ghana-what-businesses-should-know",
    title: "Data protection in Ghana: what every business that holds personal data should know",
    summary: "If your business collects information about customers, staff or suppliers, the Data Protection Act, 2012 (Act 843) applies to you. Here is an overview of the main obligations.",
    practice: "technology-cybersecurity-data-protection",
    date: "2026-11-08",
    reviewedBy: "",
    body: [
      "Almost every organisation now holds personal data: customer names and phone numbers, staff records, CCTV footage, payment details. In Ghana, the processing of that information is governed by the Data Protection Act, 2012 (Act 843), which is overseen by the Data Protection Commission. Compliance is not only about avoiding sanctions; it is also about earning the trust of the people whose information you hold.",
      "## Does the Act apply to you?",
      "The Act applies to persons who determine how and why personal data is processed, known as data controllers, and to those who process data on their behalf. In practice, most businesses, public bodies and non-profit organisations that hold information about identifiable individuals are within its scope.",
      "## Registration",
      "Data controllers are required to register with the Data Protection Commission, and registration must be renewed periodically. Businesses that have never registered should take steps to do so.",
      "## The core principles",
      "Act 843 requires personal data to be processed in line with a set of data protection principles. In summary, a business should:",
      [
        "be accountable for the personal data it controls;",
        "process data lawfully and fairly, with a proper basis such as consent, a contract or a legal obligation;",
        "collect data for a specific, explicit and lawful purpose, and not use it for incompatible purposes;",
        "keep data accurate, complete and no longer than necessary;",
        "be open about what it collects and why;",
        "protect data with appropriate technical and organisational security measures; and",
        "allow individuals to exercise their rights over their data.",
      ],
      "## Individuals' rights",
      "People whose data you hold have rights under the Act, including the right to find out what information is held about them, to have inaccurate information corrected, and to object to certain processing. Businesses should have a simple process for receiving and responding to these requests.",
      "## Security and cybersecurity",
      "Protecting personal data is closely linked to cybersecurity. The Cybersecurity Act, 2020 (Act 1038) established the Cyber Security Authority and introduced obligations for certain sectors and service providers. Even where those specific obligations do not apply, a data breach can expose a business to regulatory, contractual and reputational consequences.",
      "## Practical first steps",
      [
        "Map what personal data you hold, where it is stored and who can access it.",
        "Confirm your registration status with the Data Protection Commission.",
        "Publish a clear privacy notice and review the consents you rely on.",
        "Put written agreements in place with vendors who process data for you.",
        "Review access controls, backups and your plan for responding to a breach.",
        "Train staff who handle personal data.",
      ],
      "The right compliance programme depends on the size of the organisation, the sensitivity of the data and the sector it operates in. A short review of current practices is usually the most efficient place to start.",
    ],
  },
  {
    slug: "court-connected-mediation-in-ghana",
    title: "Court-connected mediation in Ghana: what to expect",
    summary: "Many disputes filed in Ghana's courts can be referred to mediation. Here is how the process works, and why it often produces faster, more durable outcomes than a trial.",
    practice: "family-adr-mediation",
    date: "2026-11-08",
    reviewedBy: "",
    body: [
      "Litigation can take years, and it rarely repairs the relationship between the parties. For that reason, the courts in Ghana encourage parties to consider resolving suitable disputes through mediation, and court-connected mediation has become an established part of the justice system. The Alternative Dispute Resolution Act, 2010 (Act 798) provides the wider legal framework for mediation and other forms of alternative dispute resolution.",
      "## What is court-connected mediation?",
      "In court-connected mediation, a case that has already been filed in court is referred to a trained mediator, who meets with the parties to help them reach their own agreement. The mediator does not decide who is right. Instead, they help each side understand the other's position, explore options and negotiate terms that both can accept.",
      "## What happens during mediation?",
      [
        "The court refers the matter, and a mediator is assigned.",
        "The parties, and usually their lawyers, attend one or more mediation sessions.",
        "The mediator may meet the parties together and separately to explore settlement options.",
        "If an agreement is reached, its terms are written down and signed.",
        "The agreement is returned to the court, which can adopt it so that it is enforceable.",
        "If no agreement is reached, the case continues in court.",
      ],
      "## Why choose mediation?",
      "Mediation is generally quicker and less expensive than a full trial, and it gives the parties control over the outcome rather than leaving it to a judge. Discussions in mediation are generally confidential, which allows parties to speak more openly. It is particularly valuable where the parties will continue to deal with each other, as in family matters, landlord and tenant relationships, partnerships and long-term commercial contracts.",
      "## Which disputes are suitable?",
      "Many civil disputes are suitable for mediation, including contract and debt claims, land and boundary disputes, family and matrimonial matters, and employment disagreements. Some matters, such as those involving serious allegations or where one party needs an urgent court order, may be less suitable or may need to be handled in parallel with court proceedings.",
      "## How to prepare",
      [
        "Be clear about what you need from the outcome, and what you could accept.",
        "Bring the documents that support your position.",
        "Listen to the other side's concerns; settlement depends on both parties.",
        "Take advice on the strengths and risks of your case before the session.",
        "Make sure any agreement is clear, complete and capable of being carried out.",
      ],
      "A settlement reached through mediation can save significant time and cost and preserve important relationships. Taking advice before and during the process helps ensure that any agreement properly protects your interests.",
    ],
  },
];
