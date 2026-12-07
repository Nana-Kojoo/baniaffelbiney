/* Practice areas, in the order they appear on the site.
   Contacts for each area come from the `areas` list on each lawyer in lawyers.mjs.
   `image` is a key from photos.mjs.
   `legislation` is shown as "Key legal frameworks"; leave the list empty to hide it. */

export const PRACTICE_AREAS = [
  {
    slug: "corporate-commercial",
    image: "accra-skyline",
    title: "Corporate & Commercial Law",
    summary: "Company formation, governance, commercial contracts, transactions, compliance and employment matters for businesses and investors.",
    intro: "We advise businesses at every stage of their lifecycle, from incorporation to significant transactions. Our corporate and commercial practice combines careful drafting with a clear view of the commercial objective, so that structures, agreements and governance arrangements support the way our clients actually operate.",
    matters: [
      "Company formation, registration and corporate structuring",
      "Shareholder, joint venture and partnership agreements",
      "Commercial contracts, including supply, distribution and service agreements",
      "Corporate governance and board advisory",
      "Regulatory compliance and internal compliance systems",
      "Mergers, acquisitions and corporate due diligence",
      "Employment contracts, workplace policies and labour relations",
    ],
    approach: [
      "We start with the outcome the client needs, then build the legal structure around it. Advice is delivered in plain language, with the risks and options set out clearly so that decisions can be made with confidence and on time.",
      "Our team includes lawyers with prior careers in quality assurance, auditing and compliance management, and in public administration. That experience informs how we design governance and compliance frameworks that are practical to run, not just correct on paper.",
    ],
    legislation: [
      "Companies Act, 2019 (Act 992)",
      "Labour Act, 2003 (Act 651)",
      "Ghana Investment Promotion Centre Act, 2013 (Act 865)",
    ],
  },
  {
    slug: "real-estate-construction",
    image: "construction",
    title: "Real Estate & Construction Law",
    summary: "Land due diligence, acquisitions, leases, registration, construction and infrastructure contracts, and compensation disputes.",
    intro: "Land and construction matters turn on documentation, timelines and compliance. We advise purchasers, vendors, developers, contractors, landlords and tenants on property transactions and construction projects, with an emphasis on thorough due diligence, careful risk allocation and enforceable agreements.",
    matters: [
      "Land title searches, due diligence and verification",
      "Sale, purchase, lease and conveyancing documentation",
      "Land registration and engagement with the Lands Commission",
      "Construction and infrastructure contracts",
      "Risk allocation, variations, delay and payment claims",
      "Compensation claims, including those arising from compulsory acquisition",
      "Landlord and tenant matters",
      "Resolution of property and construction disputes",
    ],
    approach: [
      "Most land disputes can be traced to a gap in documentation or due diligence. We treat that stage as the foundation of every property matter, identifying risk before a client commits funds and structuring the paperwork so that it holds up later.",
      "Our practice draws on direct experience of land administration at the Lands Commission and on more than 30 years of construction and quantity-surveying experience within the partnership. That gives us a practical understanding of how land is documented in Ghana and how construction projects are actually delivered.",
    ],
    legislation: [
      "Land Act, 2020 (Act 1036)",
      "Lands Commission Act, 2008 (Act 767)",
    ],
  },
  {
    slug: "banking-finance-investment",
    image: "bank-of-ghana",
    title: "Banking, Finance & Investment",
    summary: "Financing and security documentation, investment structuring, foreign investment and cross-border trade.",
    intro: "We advise borrowers, lenders, investors and businesses on the legal documentation and regulatory considerations behind financing, investment and trade transactions in Ghana and across borders.",
    matters: [
      "Loan, facility and security documentation",
      "Review and perfection of collateral and security interests",
      "Investment structuring and investor due diligence",
      "Foreign investment entry, registration and incentives",
      "International trade and cross-border commercial arrangements",
      "Regulatory considerations for financial transactions",
      "Debt recovery and enforcement of security",
    ],
    approach: [
      "Financing and investment documents allocate risk in ways that are not always obvious at signing. We review and negotiate them with precision, explain each obligation in plain terms, and keep the commercial timetable in view throughout.",
    ],
    legislation: [
      "Borrowers and Lenders Act, 2020 (Act 1052)",
      "Banks and Specialised Deposit-Taking Institutions Act, 2016 (Act 930)",
      "Ghana Investment Promotion Centre Act, 2013 (Act 865)",
    ],
  },
  {
    slug: "technology-cybersecurity-data-protection",
    image: "accra-tower",
    title: "Technology, Cybersecurity & Data Protection",
    summary: "Data protection compliance, cybersecurity obligations, technology contracts and the legal side of digital business.",
    intro: "Technology shapes how organisations operate, hold information and deal with customers. We advise on the legal framework governing personal data, electronic transactions and cybersecurity, helping clients meet their obligations and manage technology risk.",
    matters: [
      "Data protection compliance, registration and privacy notices",
      "Cybersecurity regulatory obligations and incident preparedness",
      "Technology, software licensing and outsourcing agreements",
      "Data-sharing and data-processing agreements",
      "Electronic transactions and digital commerce",
      "Governance frameworks for information and technology risk",
    ],
    approach: [
      "Compliance in this area is ongoing, not a one-off exercise. We help clients understand what the law requires of them, put proportionate policies and contracts in place, and keep those arrangements under review as their systems and the regulatory environment change.",
    ],
    legislation: [
      "Data Protection Act, 2012 (Act 843)",
      "Cybersecurity Act, 2020 (Act 1038)",
      "Electronic Transactions Act, 2008 (Act 772)",
    ],
  },
  {
    slug: "environmental-natural-resources",
    image: "environment",
    title: "Environmental & Natural Resources Law",
    summary: "Environmental permitting and compliance, natural resources, climate-related matters and environmental governance.",
    intro: "Projects that affect land, water, minerals or the wider environment face regulatory scrutiny and community interest. We advise clients on their environmental obligations and on natural resource matters, with attention to compliance, stakeholder interests and long-term sustainability.",
    matters: [
      "Environmental permits, assessments and regulatory compliance",
      "Natural resource and mining-related advisory",
      "Climate and sustainability-related legal matters",
      "Environmental aspects of land, construction and infrastructure projects",
      "Community, stakeholder and compensation issues",
      "Environmental governance and policy",
    ],
    approach: [
      "Environmental issues are easier and cheaper to manage when they are addressed at the planning stage. We work with clients early to identify permitting and compliance requirements, and we bring a practical understanding of how environmental, land and construction issues interact on real projects.",
      "Members of the firm are actively involved in environmental governance and climate platforms, which keeps our advice connected to how the regulatory landscape is developing.",
    ],
    legislation: [
      "Minerals and Mining Act, 2006 (Act 703)",
    ],
  },
  {
    slug: "public-policy-governance-electoral",
    image: "parliament",
    title: "Public Policy, Governance & Electoral Law",
    summary: "Constitutional and administrative law, public sector advisory, regulatory compliance, public procurement and election law.",
    intro: "Engaging with public institutions requires a clear understanding of statutory process, procedural fairness and how public decisions are actually made. Our team includes lawyers with senior experience inside Ghana's public institutions, including the Electoral Commission and the Ministry of Foreign Affairs.",
    matters: [
      "Constitutional and administrative law advisory",
      "Public sector and institutional advisory",
      "Election law and governance advisory",
      "Public procurement",
      "Statutory interpretation and legal opinions",
      "Regulatory compliance and engagement with public bodies",
      "Institutional risk management and governance frameworks",
    ],
    approach: [
      "We combine legal analysis with first-hand knowledge of institutional administration. That allows us to advise clients not only on what the law says, but on how processes run in practice and where procedural risk is likely to arise.",
    ],
    legislation: [
      "Constitution of the Republic of Ghana, 1992",
      "Public Procurement Act, 2003 (Act 663), as amended",
      "Electoral Commission Act, 1993 (Act 451)",
    ],
  },
  {
    slug: "family-adr-mediation",
    image: "high-court-wa",
    title: "Family, ADR, Mediation & Dispute Resolution",
    summary: "Matrimonial and family matters, mediation, negotiation and alternative dispute resolution that preserves relationships.",
    intro: "Not every dispute is best resolved in court. We help clients resolve family, commercial and personal disputes efficiently and, wherever possible, in a way that preserves the relationships involved. Where proceedings are unavoidable, we prepare for them thoroughly.",
    matters: [
      "Divorce and matrimonial proceedings",
      "Child custody, maintenance and family arrangements",
      "Mediation, including court-connected mediation",
      "Negotiation and settlement of commercial and personal disputes",
      "Arbitration and other alternative dispute resolution processes",
      "Succession and estate-related disputes",
    ],
    approach: [
      "Family and relationship-based disputes call for both legal precision and human sensitivity. We listen carefully, explain the options candidly, and pursue the route most likely to achieve a lasting resolution.",
      "Our ADR practice is led by a certified mediator with an LL.M. in Alternative Dispute Resolution who has mediated more than fifty cases as a court-connected mediator.",
    ],
    legislation: [
      "Alternative Dispute Resolution Act, 2010 (Act 798)",
      "Matrimonial Causes Act, 1971 (Act 367)",
    ],
  },
  {
    slug: "civil-commercial-litigation",
    image: "law-courts",
    title: "Civil & Commercial Litigation",
    summary: "Representation in civil, commercial, land and employment disputes, from pre-action strategy through trial to enforcement.",
    intro: "When a dispute cannot be resolved by agreement, clients need advocates who prepare thoroughly and present their case with clarity. We represent individuals and businesses in civil and commercial proceedings, including high-value land, contract and employment disputes.",
    matters: [
      "Commercial and contractual disputes",
      "Land and property litigation",
      "Labour and employment disputes",
      "Pre-action advice, demand letters and case assessment",
      "Interlocutory applications, including injunctions",
      "Trial advocacy and appeals",
      "Enforcement of judgments and debt recovery",
    ],
    approach: [
      "We give a candid assessment of the strengths and weaknesses of a matter at the outset, along with a realistic view of cost and timing. Strategy is then built around the client's objective, which is not always the same as winning every point.",
      "Our litigators are experienced in drafting pleadings and motions, both ex parte and on notice, and in advocacy before Ghanaian courts.",
    ],
    legislation: [
      "Courts Act, 1993 (Act 459)",
      "High Court (Civil Procedure) Rules, 2004 (C.I. 47)",
    ],
  },
];
