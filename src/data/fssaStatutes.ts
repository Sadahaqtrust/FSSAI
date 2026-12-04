import type { FssaStatute } from '../types/statute.ts';

export const SEED_STATUTES: FssaStatute[] = [
  {
    id: 'fssa-sec-3-definitions',
    citation: 'Section 3 · FSSA 2006 (Bill 2005)',
    chapter: 'Chapter I — Preliminary & Key Definitions',
    title: 'Statutory Definitions: Unsafe, Sub-Standard, Misbranded & Adulterant',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Establishes legal meanings for adulterant, unsafe food, sub-standard food, misbranded products, extraneous matter, and Food Business Operator (FBO) across India.',
    summaryHi:
      'यह धारा मिलावटी पदार्थ, असुरक्षित भोजन, घटिया स्तर के खाद्य, गलत लेबलिंग और फूड बिजनेस ऑपरेटर (FBO) की कानूनी परिभाषा तय करती है।',
    provisionsOverview:
      'Clarifies that food becomes unsafe when its nature, substance, or quality is injurious to human health due to toxic additions, unhygienic handling, chemical residues, or putrid spoilage. Distinguishes sub-standard food (below prescribed compositional quality without being immediately toxic) from misbranded food (deceptive packaging or false claims).',
    citizenRights: [
      'Allows citizens to classify whether a complaint involves unsafe food (criminal prosecution) or sub-standard/misbranded food (monetary adjudication).',
      'Covers street vendors, dairies, sweet shops, warehouses, e-commerce sellers, and packaged manufacturers equally as FBOs.',
    ],
    haryanaRelevance:
      'Used by Haryana Food Safety Officers and District Adjudicating Officers (ADCs) across all 22 districts when framing notices on dairy, sweets, and packaged items.',
    sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2027',
    tags: ['definitions', 'unsafe food', 'adulterant', 'misbranded', 'sub-standard', 'fbo'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-23-24-labelling-ads',
    citation: 'Sections 23 & 24 · FSSA 2006',
    chapter: 'Chapter IV — General Provisions as to Articles of Food',
    title: 'Packaging, Labelling Standards & Ban on Misleading Advertisements',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Requires every packaged food to carry truthful mandatory labels and strictly prohibits deceptive advertisements or false nutritional guarantees.',
    summaryHi:
      'हर पैक खाद्य उत्पाद पर सही लेबल, सामग्री और एक्सपायरी दर्ज होना अनिवार्य है; भ्रामक विज्ञापन या झूठे स्वास्थ्य दावों पर सख्त रोक है।',
    provisionsOverview:
      'Prohibits manufacturing or distributing packaged food without statutory declarations under Section 23, and under Section 24 bars any advertisement that misleads buyers regarding composition, origin, purity, or health efficacy—including unfair trade claims on print, television, social media, and wrappers.',
    citizenRights: [
      'Right to transparent ingredients, allergen disclosures, net weight, veg/non-veg mark, and 14-digit FSSAI license number.',
      'Right to report deceptive "100% pure", fake organic, or unverified medical claims on food ads.',
    ],
    penaltiesOrRelief: 'Up to Rs. 10 lakh penalty under Section 53 for misleading advertisements.',
    haryanaRelevance:
      'Applies to local dairy brands, packaged water suppliers, and online food delivery listings operating in Gurugram, Faridabad, Karnal, Rohtak, and across Haryana.',
    sourceUrl: 'https://www.fssai.gov.in/cms/act-2006.php',
    tags: ['labelling', 'packaging', 'advertisement', 'misleading', 'section 23', 'section 24'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-26-fbo-duties',
    citation: 'Section 26 · FSSA 2006',
    chapter: 'Chapter VI — Special Responsibilities as to Food Safety',
    title: 'Legal Responsibilities of Food Business Operators (FBOs)',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Places direct legal duty on every food manufacturer, seller, hotelier, and transporter to ensure safety at every stage of handling.',
    summaryHi:
      'हर दुकानदार, डेयरी, होटल और खाद्य निर्माता की कानूनी जिम्मेदारी है कि वह सुरक्षित, शुद्ध और लाइसेंस प्राप्त भोजन ही बेचे।',
    provisionsOverview:
      'Mandates that no operator may store, manufacture, distribute, or sell food that is unsafe, misbranded, sub-standard, contains extraneous matter, or lacks mandatory FSSAI registration/licensing. Requires maintaining hygiene standards and verifying supplier traceability.',
    citizenRights: [
      'Citizens can demand clean food handling and valid license display at eateries, dhabas, dairies, and kirana stores.',
      'Liability rests directly with the business operator if defective or expired stock is sold.',
    ],
    haryanaRelevance:
      'Core enforcement basis during Haryana FDA festival drives targeting khoya, paneer, ghee, and sweets.',
    sourceUrl: 'https://www.fssai.gov.in/cms/act-2006.php',
    tags: ['section 26', 'fbo', 'duties', 'shopkeeper', 'hotel', 'dairy'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-30-31-authorities-licensing',
    citation: 'Sections 30 & 31 · FSSA 2006',
    chapter: 'Chapter VII — Enforcement & Licensing',
    title: 'State Commissioner of Food Safety & Mandatory Licensing/Registration',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Empowers the State Commissioner of Food Safety to enforce food laws statewide and forbids operating any food business without FSSAI registration or license.',
    summaryHi:
      'राज्य खाद्य सुरक्षा आयुक्त (FDA हरियाणा) को राज्य भर में कानून लागू करने का अधिकार है और बिना FSSAI लाइसेंस/पंजीकरण खाद्य व्यवसाय चलाना अवैध है।',
    provisionsOverview:
      'Under Section 30, each State appoints a Commissioner of Food Safety who can prohibit manufacture or sale of dangerous food articles in public interest for up to one year, coordinate inspections, and sanction prosecutions. Section 31 makes registration (for petty vendors) or licensing (for larger FBOs) compulsory prior to starting operations.',
    citizenRights: [
      'Citizens can verify any Haryana vendor’s 14-digit FSSAI license number online via FoSCoS.',
      'Citizens can report unlicensed packaged water units, illegal dairies, or unregistered cloud kitchens.',
    ],
    penaltiesOrRelief: 'Operating without required license attracts imprisonment up to 6 months and fine up to Rs. 5 lakh (Section 63).',
    haryanaRelevance:
      'Administered by the Commissioner, Food and Drugs Administration (FDA) Haryana headquartered at SCO-94, Sector-5, Panchkula.',
    sourceUrl: 'https://foscos.fssai.gov.in/',
    tags: ['section 30', 'section 31', 'license', 'registration', 'commissioner', 'haryana'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-38-fso-powers',
    citation: 'Section 38 · FSSA 2006',
    chapter: 'Chapter VII — Enforcement of the Act',
    title: 'Powers of Food Safety Officer (Inspection, Sampling & Seizure)',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Authorizes Food Safety Officers to inspect premises, lift food samples for lab testing, seize suspected adulterated stocks, and examine trade records.',
    summaryHi:
      'खाद्य सुरक्षा अधिकारी (FSO) को दुकानों/फैक्ट्रियों की जांच करने, सैंपल लेने और मिलावटी खाद्य सामग्री जब्त करने का पूरा अधिकार है।',
    provisionsOverview:
      'Empowers notified Food Safety Officers to collect samples from any place where food is manufactured, stored, or sold; seize suspect articles after giving a written receipt; destroy perishable food unfit for human consumption under witnessed documentation; and inspect invoices to trace adulteration networks.',
    citizenRights: [
      'Citizens can request the local District Food Safety Officer (FSO) to inspect a suspected outlet and lift formal regulatory samples.',
      'Seizure and sampling must follow transparent witnessed procedures protecting evidence.',
    ],
    haryanaRelevance:
      'Every Haryana district has designated Food Safety Officers under the district Civil Surgeon / Designated Officer network.',
    sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2027',
    tags: ['section 38', 'fso', 'inspection', 'seizure', 'sampling'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-40-purchaser-testing',
    citation: 'Section 40 · FSSA 2006',
    chapter: 'Chapter VII — Enforcement of the Act',
    title: 'Citizen Right: Purchaser May Have Food Analysed at Lab',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Grants every ordinary buyer the statutory right to get purchased food independently tested by a notified Food Analyst and receive a fee refund if it fails standards.',
    summaryHi:
      'आम नागरिक (खरीदार) को यह कानूनी अधिकार है कि वह खरीदते समय दुकानदार को सूचना देकर किसी भी खाद्य पदार्थ की सरकारी फूड लैब में जांच करवाए; मिलावट मिलने पर जांच फीस वापस मिलती है।',
    provisionsOverview:
      'Any consumer or registered consumer association may submit a purchased food item for laboratory analysis upon paying the prescribed fee, provided the seller is informed in writing at the time of purchase that the item is being bought for analysis. If the Food Analyst confirms contravention, the fee is refunded to the purchaser and the report triggers official action.',
    citizenRights: [
      'Inform the shopkeeper or vendor at purchase time (ideally with a bill/cash memo) that you intend to test the sample under Section 40.',
      'Submit the sealed sample to a State Food Analyst or FSSAI-notified lab with prescribed fee.',
      'Receive 100% refund of the testing fee if the food fails safety or quality norms.',
    ],
    penaltiesOrRelief: 'Mandatory fee refund to citizen plus automatic forwarding to Designated Officer for legal action.',
    haryanaRelevance:
      'Haryana citizens can use notified State Food Laboratories (such as State Food Laboratory Haryana at Karnal / Chandigarh) and request formal Section 40 sample testing.',
    sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2027',
    tags: ['section 40', 'citizen right', 'food testing', 'lab test', 'refund', 'purchaser'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-42-prosecution',
    citation: 'Section 42 · FSSA 2006',
    chapter: 'Chapter VII — Enforcement of the Act',
    title: 'Procedure for Launching Prosecution & Citizen Intimation',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Sets strict 14-day timelines for lab analysis, scrutiny by the Designated Officer, sanction by the Commissioner, and mandatory notice back to the complainant.',
    summaryHi:
      'फूड लैब को 14 दिन के भीतर रिपोर्ट देनी होती है, जिसके बाद जिला नामित अधिकारी और राज्य आयुक्त कानूनी कार्रवाई शुरू करते हैं और शिकायतकर्ता नागरिक को सूचित करते हैं।',
    provisionsOverview:
      'After receiving a sample from an FSO or a citizen under Section 40, the Food Analyst issues a report within 14 days to the Designated Officer. The Designated Officer reviews whether the offence warrants monetary adjudication before the Adjudicating Officer or criminal prosecution via sanction of the Commissioner of Food Safety—and must communicate the decision to the purchaser who initiated testing.',
    citizenRights: [
      '14-day statutory timeline for Food Analyst report delivery.',
      'Right of a Section 40 citizen complainant to receive official written communication on prosecution or adjudication action.',
    ],
    haryanaRelevance:
      'Adjudication cases in Haryana are heard by the District Additional Deputy Commissioner (ADC), who serves as the Adjudicating Officer.',
    sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2027',
    tags: ['section 42', 'prosecution', '14 days', 'designated officer', 'adjudication'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-50-54-penalties',
    citation: 'Sections 50 to 54 · FSSA 2006',
    chapter: 'Chapter IX — Offences and Penalties',
    title: 'Monetary Penalties: Sub-Standard, Misbranded, Misleading Ads & Extraneous Matter',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Prescribes graduated civil fines ranging from Rs. 1 lakh to Rs. 10 lakh for quality failures, deceptive labelling, misleading advertisements, and foreign matter.',
    summaryHi:
      'घटिया खाद्य पर 5 लाख रुपये तक, गलत लेबलिंग पर 3 लाख रुपये तक, भ्रामक विज्ञापन पर 10 लाख रुपये तक और बाहरी अशुद्धि पर 1 लाख रुपये तक का जुर्माना तय है।',
    provisionsOverview:
      'Section 50 sets up to Rs. 5 lakh penalty for selling sub-standard food (with lower caps for petty vendors); Section 51 covers sub-standard food manufacturing/sale up to Rs. 5 lakh; Section 52 imposes up to Rs. 3 lakh for misbranded food; Section 53 imposes up to Rs. 10 lakh for misleading food advertisements; and Section 54 sets up to Rs. 1 lakh for food containing extraneous matter.',
    citizenRights: [
      'Provides fast-track administrative fines via District Adjudicating Officers without years of criminal trial delay.',
      'Covers false health claims, expired relabelling, and contaminated packaged snacks.',
    ],
    penaltiesOrRelief: 'Sec. 50/51: up to Rs. 5L · Sec. 52: up to Rs. 3L · Sec. 53: up to Rs. 10L · Sec. 54: up to Rs. 1L.',
    haryanaRelevance:
      'District ADCs in Haryana regularly levy penalties under Sections 50–54 in dairy, sweet shop, and packaged food cases.',
    sourceUrl: 'https://www.fssai.gov.in/cms/act-2006.php',
    tags: ['section 50', 'section 51', 'section 52', 'section 53', 'section 54', 'penalties', 'fine'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-58-59-unsafe-punishment',
    citation: 'Sections 58 & 59 · FSSA 2006',
    chapter: 'Chapter IX — Offences and Penalties',
    title: 'General Penalties & Imprisonment for Unsafe / Toxic Food',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Establishes up to Rs. 2 lakh penalty for general regulatory breaches (Sec. 58) and severe jail terms plus heavy fines for selling unsafe food causing harm or death (Sec. 59).',
    summaryHi:
      'असुरक्षित या जहरीला भोजन बेचने पर (धारा 59) जेल की सजा और भारी जुर्माना है; मृत्यु होने की स्थिति में आजीवन कारावास और न्यूनतम 10 लाख रुपये जुर्माने का प्रावधान है।',
    provisionsOverview:
      'Section 58 acts as the general contravention penalty (up to Rs. 2 lakh). Section 59 grades criminal punishment for unsafe food: imprisonment up to 3–6 months and fine up to Rs. 1–3 lakh where no injury occurs; up to 1 year and Rs. 3 lakh for non-grievous injury; up to 6 years and Rs. 5 lakh for grievous injury; and minimum 7 years up to life imprisonment with at least Rs. 10 lakh fine if unsafe food causes death.',
    citizenRights: [
      'Severe criminal deterrence against synthetic milk, toxic fruit ripening chemicals, and contaminated street or wedding catering food.',
    ],
    penaltiesOrRelief: 'Up to life imprisonment and minimum Rs. 10 lakh fine in fatal unsafe-food cases.',
    haryanaRelevance:
      'Invoked by FDA Haryana against synthetic paneer/khoya factories and hazardous chemical adulteration rackets.',
    sourceUrl: 'https://www.fssai.gov.in/cms/act-2006.php',
    tags: ['section 58', 'section 59', 'unsafe food', 'jail', 'imprisonment', 'adulteration'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-sec-65-consumer-compensation',
    citation: 'Section 65 · FSSA 2006',
    chapter: 'Chapter IX — Offences and Penalties',
    title: 'Mandatory Monetary Compensation for Consumer Injury or Death',
    type: 'Bare Act (FSSA 2005/2006)',
    year: '2006',
    summaryEn:
      'Entitles victims of unsafe food (or their families) to direct financial compensation ordered against the offender, including interim relief within 30 days in fatal cases.',
    summaryHi:
      'असुरक्षित भोजन से बीमार होने, गंभीर चोट लगने या मृत्यु होने पर पीड़ित या परिवार को सीधे आर्थिक मुआवजा मिलता है—मृत्यु पर न्यूनतम 5 लाख रुपये (30 दिन में अंतरिम राहत सहित)।',
    provisionsOverview:
      'Requires the Adjudicating Officer or Court to direct the guilty FBO to pay victim compensation in addition to statutory fines: not less than Rs. 5 lakh in case of death, up to Rs. 3 lakh for grievous injury, and up to Rs. 1 lakh for all other injuries—with compensation payable within six months and interim relief of Rs. 5 lakh within 30 days for fatal incidents.',
    citizenRights: [
      'Death caused by unsafe food: Minimum Rs. 5 lakh compensation (interim relief within 30 days).',
      'Grievous health injury: Up to Rs. 3 lakh compensation.',
      'Other food poisoning or medical injury: Up to Rs. 1 lakh compensation.',
    ],
    penaltiesOrRelief: 'Min. Rs. 5L (death) · Up to Rs. 3L (grievous injury) · Up to Rs. 1L (other injury).',
    haryanaRelevance:
      'Citizens affected by food poisoning at restaurants, wedding caterers, or packaged items in Haryana can preserve medical bills and claim Section 65 relief.',
    sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2027',
    tags: ['section 65', 'compensation', 'muavza', 'food poisoning', 'injury', 'death'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-amendment-2008',
    citation: 'FSS (Amendment) Act, 2008 (Act No. 13 of 2008)',
    chapter: 'Parliamentary Amendments to FSSA',
    title: 'Food Safety and Standards (Amendment) Act, 2008 — Authority Governance',
    type: 'Amendment',
    year: '2008',
    summaryEn:
      'First parliamentary amendment refining FSSAI composition, part-time membership rules, Selection Committee process, and Chairperson tenure/age criteria.',
    summaryHi:
      '2008 के प्रथम संशोधन अधिनियम ने FSSAI की संरचना, चयन समिति और अध्यक्ष/सदस्यों के कार्यकाल व योग्यता संबंधी नियमों को स्पष्ट किया।',
    provisionsOverview:
      'Amended Sections 5, 6, and 7 of the principal 2006 Act to clarify part-time member eligibility (preventing conflicting commercial interests), streamline the Selection Committee for appointing the Chairperson and members, and align age limits for full-time office bearers.',
    citizenRights: [
      'Strengthened institutional independence of FSSAI standards-setting away from commercial conflicts.',
    ],
    haryanaRelevance:
      'Governs the central Food Authority whose regulations apply automatically across Haryana.',
    sourceUrl: 'https://www.fssai.gov.in/cms/act-2006.php',
    tags: ['amendment', '2008', 'act 13', 'governance', 'fssai'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssa-jan-vishwas-amendment-2023',
    citation: 'Jan Vishwas (Amendment of Provisions) Act, 2023 · FSSA Schedule',
    chapter: 'Parliamentary Amendments to FSSA',
    title: 'Jan Vishwas Act 2023 Amendments to FSSA Penalties',
    type: 'Amendment',
    year: '2023',
    summaryEn:
      'Rationalized minor procedural offences under FSSA into higher monetary adjudication penalties while keeping strict criminal jail terms intact for unsafe food causing harm.',
    summaryHi:
      'जन विश्वास अधिनियम 2023 के तहत कुछ मामूली तकनीकी उल्लंघनों में जेल के बजाय बढ़े हुए आर्थिक जुर्माने का प्रावधान किया गया, जबकि असुरक्षित भोजन से नुकसान पर कठोर सजा जारी है।',
    provisionsOverview:
      'Updated selected non-injury technical compliance provisions (including Sections 59(i) where no injury occurred, Section 61 false information, and Section 63 licensing non-compliance) to focus court resources on serious public health offences while empowering Adjudicating Officers to impose swift financial penalties up to revised limits.',
    citizenRights: [
      'Faster disposal of routine vendor compliance violations via District Adjudicating Officers.',
      'Strict criminal imprisonment remains fully enforceable whenever unsafe food causes injury or death.',
    ],
    haryanaRelevance:
      'Speeds up adjudication outcomes before Haryana District ADCs for licensing and technical violations.',
    sourceUrl: 'https://www.indiacode.nic.in/',
    tags: ['amendment', '2023', 'jan vishwas', 'penalties', 'decriminalization'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fss-rules-2011-enforcement-sampling',
    citation: 'FSS Rules, 2011 · Rules 2.1, 2.4 & 3.1 (Amended up to 2024)',
    chapter: 'Food Safety and Standards Rules, 2011 (under Section 91)',
    title: 'Sampling Protocol, 14-Day Lab Analysis (Form VI/VII) & District Adjudication',
    type: 'FSS Rules 2011',
    year: '2011–2024',
    summaryEn:
      'Operational rulebook specifying authority qualifications, 4-part sample sealing, citizen sample testing (Rule 2.4.4), Form VI/VII lab reporting, and Adjudication hearings.',
    summaryHi:
      'FSS नियम 2011 में सैंपल को 4 भागों में सील करने, नागरिक द्वारा जांच करवाने (नियम 2.4.4), 14 दिन में लैब रिपोर्ट (फॉर्म VI/VII) और जिला न्यायनिर्णयन (ADC सुनवाई) की पूरी प्रक्रिया दी गई है।',
    provisionsOverview:
      'Rule 2.1 defines qualifications and duties of State Commissioners, Designated Officers, FSOs, and Food Analysts (updated via Ministry of Health Gazette amendments). Rule 2.4 prescribes splitting regulatory samples into 4 sealed parts, dispatch under Form VI, lab reporting in Form VII within 14 days, and Rule 2.4.4 operationalizes citizen-submitted Section 40 samples. Rule 3.1 governs fair hearing notices and penalty orders before the District Adjudicating Officer and appeals to the Food Safety Appellate Tribunal.',
    citizenRights: [
      'Rule 2.4.4 guarantees clear step-by-step handling when a citizen submits a food sample for lab analysis.',
      'Rule 3.1 ensures written reasoned adjudication orders and right of appeal.',
    ],
    haryanaRelevance:
      'Directly governs every sample lifted by FDA Haryana FSOs and every adjudication hearing before District ADCs in Haryana.',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-rules--2011.php',
    tags: ['rules 2011', 'rule 2.4', 'rule 2.4.4', 'rule 3.1', 'form vi', 'sampling', 'adjudication'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'fssai-reg-prohibition-claims-labelling',
    citation: 'FSS Regulations (2011, 2018 & 2020 Compendium)',
    chapter: 'Core Consumer Protection Regulations under Section 92',
    title: 'Key FSSAI Regulations: Sales Bans, Advertising Claims & Front-of-Pack Labelling',
    type: 'FSSAI Regulation',
    year: '2011–2025',
    summaryEn:
      'Consolidates citizen-facing regulations banning calcium carbide ripening and loose edible oil, curbing misleading claims, and enforcing full nutrition/allergen labelling.',
    summaryHi:
      'इन विनियमों के तहत फल पकाने के लिए कैल्शियम कार्बाइड और खुला खाद्य तेल बेचना प्रतिबंधित है, साथ ही झूठे स्वास्थ्य दावों व अधूरे लेबल पर सख्त पाबंदी है।',
    provisionsOverview:
      'Includes FSS (Prohibition & Restrictions on Sales) Regulations 2011 (banning calcium carbide under Reg. 2.3.5, loose edible oil, and non-permitted dyes), FSS (Advertising & Claims) Regulations 2018 (blocking unsubstantiated "100% fruit juice" or misleading organic/health claims), and FSS (Labelling & Display) Regulations 2020 (mandating allergen notices, expiry clarity, and restaurant menu calorie disclosures for chains).',
    citizenRights: [
      'Right to refuse artificially carbide-ripened mangoes/bananas and loose unlabelled mustard oil.',
      'Right to transparent expiry dates and genuine nutrition claims on every food packet.',
    ],
    haryanaRelevance:
      'Crucial for Haryana consumers during summer fruit harvests, mustard oil purchases, and festive dairy buying.',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    tags: ['regulations', 'calcium carbide', 'edible oil', 'labelling 2020', 'claims 2018'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
  {
    id: 'haryana-fda-citizen-action-protocol',
    citation: 'FDA Haryana Enforcement & Grievance Protocol',
    chapter: 'Haryana State Citizen Guide (22 Districts)',
    title: 'How Any Citizen of Haryana Can File a Food Safety Complaint & Escalate',
    type: 'Haryana State Enforcement',
    year: '2025',
    summaryEn:
      'Official contacts, Panchkula headquarters address, helplines, and step-by-step complaint procedure for residents across all 22 districts of Haryana.',
    summaryHi:
      'हरियाणा के सभी 22 जिलों के नागरिकों के लिए खाद्य मिलावट की शिकायत दर्ज करने के आधिकारिक हेल्पलाइन नंबर, FDA पंचकूला मुख्यालय पता और चरणबद्ध प्रक्रिया।',
    provisionsOverview:
      'The Food and Drugs Administration (FDA) Haryana operates from SCO-94, Sector-5, Panchkula (Phone: 0172-2590001, 0172-2582557, 0172-2583189; Email: jcfood.fda-hry@gov.in / haryanafda@gmail.com). Citizens can lodge tracked complaints online via FSSAI Food Safety Connect / FoSCoS (foscos.fssai.gov.in), call the national FSSAI toll-free helpline 1800-11-2100, or contact Haryana consumer/food helplines 1800-180-2087 and 1967. District Designated Officers (DOs) and Food Safety Officers (FSOs) handle local inspections in Gurugram, Faridabad, Karnal, Panipat, Rohtak, Hisar, Ambala, Sonipat, Rewari, Sirsa, Kurukshetra, and all other districts.',
    citizenRights: [
      'Preserve the purchase bill/UPI receipt, photograph the product batch/expiry/shop signage, and keep a sealed sample.',
      'Submit a tracked grievance on Food Safety Connect (foscos.fssai.gov.in) or call 1800-11-2100 (FSSAI) / 0172-2590001 (FDA Haryana HQ, Panchkula).',
      'For urgent local adulteration, email jcfood.fda-hry@gov.in or approach the District Designated Officer (Food Safety) / ADC office in your Haryana district.',
      'Invoke Section 40 for independent lab analysis or Section 65 for compensation in food-poisoning injury cases.',
    ],
    penaltiesOrRelief: 'FDA Haryana HQ: SCO-94, Sector-5, Panchkula · 0172-2590001 · FSSAI Toll-Free: 1800-11-2100 · Haryana Helpline: 1800-180-2087 / 1967.',
    haryanaRelevance:
      'Direct practical roadmap for every resident, student, homemaker, and consumer across urban and rural Haryana.',
    sourceUrl: 'https://foscos.fssai.gov.in/',
    tags: ['haryana', 'fda haryana', 'panchkula', 'karnal', 'gurugram', 'faridabad', 'helpline', 'complaint'],
    pulledVia: 'Statutory Compendium',
    updatedAt: '2025-11-20T08:00:00.000Z',
  },
];
