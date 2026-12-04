import type { LabellingRecord } from '../types/labelling.ts';

export const SEED_LABELLING_RECORDS: LabellingRecord[] = [
  // =========================================================================
  // PART A: GAZETTED FSSAI FOOD LABELLING REGULATIONS (2011 FIRST VERSION -> 2026)
  // =========================================================================
  {
    id: 'lbl-2011-original',
    versionCode: 'LBL-2011-V1',
    instrumentType: 'Gazetted Regulation (Original)',
    isGazetted: true,
    appliesToEcommerce: false,
    title: 'Food Safety and Standards (Packaging and Labelling) Regulations, 2011 — First Version',
    officialRef: 'G.S.R. / F.No. 2-15015/30/2010 · Notified under Section 92, FSSA 2006',
    issuedDate: '2011-08-01',
    effectiveDate: '2011-08-05',
    legalStatus: 'Superseded',
    summaryEn:
      'India’s first unified food labelling regulation under the FSS Act, 2006, consolidating earlier Prevention of Food Adulteration (PFA) rules into standardized pre-packaged declarations.',
    summaryHi:
      'FSSA 2006 के तहत भारत का पहला एकीकृत खाद्य लेबलिंग नियम (2011), जिसने पैक भोजन पर सामग्री सूची, वेज/नॉन-वेज चिह्न, पोषण तालिका और एक्सपायरी दर्ज करना अनिवार्य किया।',
    keyMandates: [
      'Combined general packaging material rules and pre-packaged labelling declarations under one framework.',
      'Mandated product name, ingredient list in descending weight order, nutritional info per 100g/100ml, veg/non-veg symbols, net quantity, lot/batch number, and Best Before / Use By dates.',
      'Required manufacturer/packer/importer name and complete street address along with country of origin for imports.',
    ],
    legalEnforceabilityNote:
      'Formally Gazetted under Section 92 of FSSA 2006. Packaging rules were later separated into FSS (Packaging) Regulations, 2018, and labelling clauses were fully superseded by the 2020 Labelling & Display Regulations.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2013-2018-amendments',
    versionCode: 'LBL-2013-2018',
    instrumentType: 'Gazetted Amendment',
    isGazetted: true,
    appliesToEcommerce: false,
    title: 'Progressive Amendments to 2011 Labelling Rules (2013–2018): FSSAI Logo, Trans-Fats & Oil Blends',
    officialRef: 'Multiple Gazette Notifications (2013–2018) amending FSS (Packaging & Labelling) Reg. 2011',
    issuedDate: '2018-05-01',
    effectiveDate: '2018-07-01',
    legalStatus: 'Superseded',
    summaryEn:
      'Series of Gazette amendments that introduced mandatory FSSAI logo and 14-digit license number on packs, trans-fat/saturated fat disclosures, edible oil blend percentages, and fortified/organic marks.',
    summaryHi:
      '2013 से 2018 के बीच हुए राजपत्रित संशोधनों ने पैकेट पर 14 अंकों का FSSAI लाइसेंस नंबर, ट्रांस-फैट विवरण, मिश्रित खाद्य तेल प्रतिशत और +F / जैविक भारत चिह्न अनिवार्य किए।',
    keyMandates: [
      'Mandated display of the FSSAI logo alongside the 14-digit license number on the Principal Display Panel (PDP).',
      'Added compulsory declarations for trans fats and saturated fats where hydrogenated fats/bakery fats are used.',
      'Required exact percentage declarations on blended multi-source edible vegetable oils and introduced statutory endorsements for +F fortified staples and Jaivik Bharat organic foods.',
    ],
    legalEnforceabilityNote:
      'Gazetted statutory amendments under Section 92; substantive provisions were absorbed and expanded inside the 2020 Labelling & Display Regulations.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2020-principal',
    versionCode: 'LBL-2020-V2',
    instrumentType: 'Gazetted Regulation (Original)',
    isGazetted: true,
    appliesToEcommerce: true,
    title: 'Food Safety and Standards (Labelling and Display) Regulations, 2020 — Principal Active Code',
    officialRef: 'F.No. 1-94/FSSAI/SP(Labelling)/2014(Pt-2) · Gazetted Nov 17 / Dec 14, 2020',
    issuedDate: '2020-12-14',
    effectiveDate: '2022-07-01',
    legalStatus: 'Active',
    summaryEn:
      'Comprehensive overhaul superseding 2011 labelling rules—introducing %RDA per-serve nutrition tables, allergen declarations, restaurant menu calorie labelling, and statutory e-commerce pre-purchase label display.',
    summaryHi:
      '2011 के पुराने नियमों को बदलकर लागू किया गया मुख्य लेबलिंग कानून (2020), जिसमें प्रति-सर्विंग %RDA, एलर्जी चेतावनी, रेस्तरां मेन्यू कैलोरी और ई-कॉमर्स पर खरीद से पहले पूरा लेबल दिखाना अनिवार्य हुआ।',
    keyMandates: [
      'Mandated %RDA (Recommended Dietary Allowance) per serve for energy, added sugar, total fat, saturated fat, trans fat, and sodium.',
      'Introduced compulsory allergen declarations (cereals with gluten, milk, peanuts, tree nuts, soy, fish, sulphites) and standardized non-veg brown triangle symbol.',
      'Chapter 3 required food service chains (10+ outlets) and e-commerce food aggregators to display calorific values, allergens, and veg/non-veg status on menus.',
      'Regulation 5(14) mandated e-commerce platforms to display full mandatory label declarations (except batch/lot and expiry/best-before) legibly before checkout.',
    ],
    ecommerceImpact:
      'First Gazetted statutory mandate binding e-commerce marketplaces to show full product labelling (ingredients, nutrition, allergens, FSSAI license) prior to purchase.',
    legalEnforceabilityNote:
      'Binding Principal Gazetted Regulation under Section 92 of FSSA 2006. Hard pan-India enforcement date for Chapter 3 and updated labels was aligned to July 1, 2022 via FSSAI extension directions.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2021-amendment-1',
    versionCode: 'LBL-2021-A1',
    instrumentType: 'Gazetted Amendment',
    isGazetted: true,
    appliesToEcommerce: true,
    title: 'FSS (Labelling and Display) First Amendment Regulations, 2021',
    officialRef: 'Gazette Notification dated Sept 10, 2021 (coupled with Oct 22, 2021 Extension Order)',
    issuedDate: '2021-09-10',
    effectiveDate: '2022-07-01',
    legalStatus: 'Active',
    summaryEn:
      'First Gazetted amendment to the 2020 Labelling & Display code—refining nutrition table rules, category-specific declarations, and standardized display formatting.',
    summaryHi:
      '2020 लेबलिंग नियमों का पहला राजपत्रित संशोधन (सितंबर 2021), जिसने पोषण तालिका, विशेष खाद्य श्रेणियों और डिस्प्ले प्रारूप को स्पष्ट किया।',
    keyMandates: [
      'Clarified nutritional declaration rounding, serving-size formatting, and category-specific statutory statements.',
      'Harmonized declaration wording for pan masala, sweeteners, and specialty beverages.',
      'Paired with FSSAI’s Oct 22, 2021 transition direction moving full compliance enforcement to July 1, 2022.',
    ],
    ecommerceImpact:
      'Aligned digital product detail pages and restaurant aggregator menu displays with the July 1, 2022 enforcement timeline.',
    legalEnforceabilityNote:
      'Gazetted statutory amendment fully in force under FSSA 2006.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2022-amendment-2',
    versionCode: 'LBL-2022-A2',
    instrumentType: 'Gazetted Amendment',
    isGazetted: true,
    appliesToEcommerce: true,
    title: 'FSS (Labelling and Display) Second Amendment Regulations, 2022',
    officialRef: 'Gazette Notification dated Sept 29, 2022',
    issuedDate: '2022-09-29',
    effectiveDate: '2023-05-01',
    legalStatus: 'Active',
    summaryEn:
      'Updated technical product categorization, statutory caution phrasing, and labelling alignments for packaged consumer goods.',
    summaryHi:
      'द्वितीय राजपत्रित संशोधन (सितंबर 2022) ने उत्पाद वर्गीकरण, वैधानिक चेतावनी वाक्यांशों और तकनीकी लेबलिंग मानकों को अद्यतन किया।',
    keyMandates: [
      'Refined product categorization terms and mandatory advisory statements across packaged food lines.',
      'Aligned allergen and nutritional formatting for multi-pack and combo consumer packs.',
      'Clarified date marking consistency across domestically manufactured and imported food packs.',
    ],
    ecommerceImpact:
      'Required online combo packs and bundled grocery listings to mirror physical statutory caution text.',
    legalEnforceabilityNote:
      'Gazetted statutory amendment actively enforced across India.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2022-amendment-3',
    versionCode: 'LBL-2022-A3',
    instrumentType: 'Gazetted Amendment',
    isGazetted: true,
    appliesToEcommerce: false,
    title: 'FSS (Labelling and Display) Third Amendment Regulations, 2022',
    officialRef: 'Gazette Notification dated Oct 11, 2022',
    issuedDate: '2022-10-11',
    effectiveDate: '2023-05-01',
    legalStatus: 'Active',
    summaryEn:
      'Fine-tuned exemptions and legibility provisions for small/micro packaging surfaces and standardized compliance phrasing.',
    summaryHi:
      'तृतीय राजपत्रित संशोधन (अक्टूबर 2022) ने छोटे पैकेटों के लिए छूट और पठनीयता मानकों को स्पष्ट किया।',
    keyMandates: [
      'Adjusted mandatory declaration layouts and font-height tolerances for compact retail packs.',
      'Clarified labelling obligations on specialty agricultural and single-ingredient products.',
      'Improved alignment between Legal Metrology (Packaged Commodities) rules and FSSAI label panels.',
    ],
    legalEnforceabilityNote:
      'Gazetted statutory amendment actively enforced under Section 92.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2025-july1-reform',
    versionCode: 'LBL-2025-POLICY',
    instrumentType: 'Non-Gazetted Direction / Advisory',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'Uniform July 1st Annual Enforcement Date Reform for All Labelling Amendments (2025)',
    officialRef: 'FSSAI Policy Decision / Press & Administrative Order (Jan 2025)',
    issuedDate: '2025-01-15',
    effectiveDate: '2025-07-01',
    legalStatus: 'Active',
    summaryEn:
      'Landmark FSSAI reform fixing July 1st every year as the single predictable enforcement date for all future labelling amendments (minimum 180 days post-notification), curbing packaging waste.',
    summaryHi:
      'जनवरी 2025 का प्रमुख FSSAI नीतिगत सुधार: भविष्य के सभी खाद्य लेबलिंग संशोधन हर वर्ष केवल 1 जुलाई से (कम से कम 180 दिन के संक्रमण समय के साथ) लागू होंगे।',
    keyMandates: [
      'Fixes July 1st annually as the sole enforcement date for all new FSSAI labelling amendments.',
      'Guarantees at least a 180-day transition window from Gazette notification before mandatory compliance kicks in.',
      'Prevents repeated scrapping of pre-printed packaging inventories and aligns e-commerce catalogue refresh cycles.',
    ],
    ecommerceImpact:
      'Synchronizes brand packaging updates and e-commerce product-image refreshes to a predictable annual July 1 compliance window.',
    legalEnforceabilityNote:
      'Administrative policy framework adopted by the Food Authority; reflected directly in the July 1, 2027 and July 1, 2028 enforcement dates of the 2026 Gazetted Amendments.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2026-amendment-1',
    versionCode: 'LBL-2026-A1',
    instrumentType: 'Gazetted Amendment',
    isGazetted: true,
    appliesToEcommerce: true,
    title: 'FSS (Labelling and Display) First Amendment Regulations, 2026 — Non-Retail Containers & Small Packs',
    officialRef: 'Gazette Notification dated March 24, 2026 (Enforcement: July 1, 2027)',
    issuedDate: '2026-03-24',
    effectiveDate: '2027-07-01',
    legalStatus: 'Upcoming Enforcement',
    summaryEn:
      'Introduces mandatory statutory markings for Non-Retail Containers, relaxes FSSAI logo printing on tiny packs (<= 100 sq.cm) inside multi-packs, and refines infant food & supplement nutrition tables.',
    summaryHi:
      '2026 का प्रथम राजपत्रित संशोधन (24 मार्च 2026; लागू 1 जुलाई 2027): नॉन-रिटेल कंटेनरों पर स्पष्ट चेतावनी, छोटे पैकेट (<=100 वर्ग सेमी) पर छूट और शिशु/सप्लीमेंट लेबल नियमों में सुधार।',
    keyMandates: [
      'Non-Retail Containers (B2B bulk sacks/cartons) must carry food name, FSSAI logo/license, date marking, storage instructions, and explicit text: "NON-RETAIL CONTAINER" or "NOT FOR DIRECT SALE TO CONSUMER".',
      'Small retail packages (surface area <= 100 sq.cm) exempted from printing FSSAI logo directly if the outer multi-unit retail pack displays it.',
      'Exempts infant nutrition products from redundant %RDA / servings-per-pack lines under specified rules and exempts low-calorie tablet/capsule health supplements from full macronutrient tables.',
      'Clarifies statutory definitions for minimally processed foods.',
    ],
    ecommerceImpact:
      'Directly prevents dark-store and B2B bulk/non-retail food packs from being broken open and sold individually to retail e-commerce buyers.',
    legalEnforceabilityNote:
      'Formally Gazetted under Section 92 on March 24, 2026; mandatory compliance begins July 1, 2027 under the uniform annual enforcement cycle.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'lbl-2026-amendment-2',
    versionCode: 'LBL-2026-A2',
    instrumentType: 'Gazetted Amendment',
    isGazetted: true,
    appliesToEcommerce: true,
    title: 'FSS (Labelling and Display) Second Amendment Regulations, 2026 — Mandatory Milk & Dairy Logo',
    officialRef: 'Gazette Notification dated November 6, 2026 (Enforcement: July 1, 2028)',
    issuedDate: '2026-11-06',
    effectiveDate: '2028-07-01',
    legalStatus: 'Upcoming Enforcement',
    summaryEn:
      'Mandates a dedicated distinctive identification logo on the Principal Display Panel of all milk, milk products, and composite dairy products with strict package-size dimensional rules.',
    summaryHi:
      '2026 का द्वितीय राजपत्रित संशोधन (6 नवंबर 2026; लागू 1 जुलाई 2028): सभी दूध, डेयरी और मिश्रित दुग्ध उत्पादों के मुख्य पैनल (PDP) पर विशिष्ट डेयरी लोगो लगाना अनिवार्य।',
    keyMandates: [
      'Requires a prescribed distinctive logo on the Principal Display Panel (PDP) of all authentic milk, milk products, and composite dairy items.',
      'Specifies tiered minimum logo dimensions proportional to the Principal Display Panel surface area.',
      'Helps Indian consumers instantly distinguish genuine dairy products from non-dairy analogues (such as vegetable-fat cheese/paneer analogues).',
    ],
    ecommerceImpact:
      'Online grocery and quick-commerce platforms will be required to display the distinctive dairy logo on product images so consumers can separate genuine paneer/ghee/milk from non-dairy analogues.',
    legalEnforceabilityNote:
      'Formally Gazetted under Section 92 on November 6, 2026; mandatory compliance takes effect on July 1, 2028.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },

  // =========================================================================
  // PART B: NON-GAZETTED GUIDELINES, ADVISORIES & DIRECTIONS FOR E-COMMERCE MARKETPLACES
  // =========================================================================
  {
    id: 'ecom-ng-2017-operations',
    versionCode: 'ECOM-NG-001',
    instrumentType: 'Non-Gazetted E-Commerce Guideline',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'Guidelines for Operations of E-Commerce Food Business Operators (Foundational Non-Gazetted Framework)',
    officialRef: 'FSSAI Executive Operational Guidelines (Feb 2017 / Re-affirmed under Licensing Regs)',
    issuedDate: '2017-02-02',
    effectiveDate: '2017-02-02',
    legalStatus: 'Active',
    summaryEn:
      'First dedicated non-gazetted operational rulebook defining obligations of marketplace aggregators vs. inventory-led e-commerce FBOs, seller agreements, and pre-purchase label visibility.',
    summaryHi:
      'ई-कॉमर्स फूड बिजनेस ऑपरेटर्स के संचालन हेतु पहला गैर-राजपत्रित दिशानिर्देश (2017), जिसमें मार्केटप्लेस की जिम्मेदारी, विक्रेता FSSAI लाइसेंस सत्यापन और लेबल पारदर्शिता तय की गई।',
    keyMandates: [
      'Requires e-commerce platforms to sign formal compliance agreements with every listed seller and verify active FSSAI license/registration prior to listing.',
      'Mandates display of legible Principal Display Panel images and mandatory food information prior to consumer purchase.',
      'Establishes platform responsibility to delist unsafe, recalled, or non-compliant food listings immediately upon FSSAI or State FDA notice.',
    ],
    ecommerceImpact:
      'Applies to Amazon, Flipkart, BigBasket, Blinkit, Zepto, Swiggy, Zomato, JioMart, and D2C marketplaces.',
    legalEnforceabilityNote:
      'Issued originally as non-gazetted administrative guidelines (not standalone Gazette rules); subsequently reinforced through Licensing Amendment regulations and Section 16(5) enforcement orders.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-2021-license-display',
    versionCode: 'ECOM-NG-002',
    instrumentType: 'Non-Gazetted E-Commerce Guideline',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'Non-Gazetted Direction: Mandatory Display of FSSAI License on Receipts, Invoices & Aggregator Apps',
    officialRef: 'FSSAI Order F.No. 15(31)2020/FoSCoS/RCD/FSSAI (June 8, 2021 & Extensions)',
    issuedDate: '2021-06-08',
    effectiveDate: '2022-01-01',
    legalStatus: 'Active',
    summaryEn:
      'Administrative order issued without Gazette notification requiring all FBOs and e-commerce food aggregators to print/display the 14-digit FSSAI license number on digital receipts, invoices, and restaurant pages.',
    summaryHi:
      'बिना राजपत्र अधिसूचना जारी प्रशासनिक आदेश (2021): सभी रेस्तरां, ई-कॉमर्स विक्रेताओं और फूड डिलीवरी ऐप्स को बिल/इनवॉइस व ऐप पेज पर 14 अंकों का FSSAI लाइसेंस नंबर दिखाना अनिवार्य।',
    keyMandates: [
      'Every cash memo, digital invoice, and online order receipt must prominently print the seller/restaurant 14-digit FSSAI License or Registration number.',
      'Enables consumers to trace exact legal liability and file Food Safety Connect complaints using the invoice license number.',
      'Food delivery apps must block onboarding of cloud kitchens and restaurants lacking active FoSCoS licenses.',
    ],
    ecommerceImpact:
      'Directly enforced on Swiggy, Zomato, EatClub, ONDC food networks, and grocery marketplaces.',
    legalEnforceabilityNote:
      'Issued via administrative Order under Section 16(5) of FSSA without fresh Gazette notification; enforced during FoSCoS inspections and marketplace audits.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-2024-health-drink',
    versionCode: 'ECOM-NG-003',
    instrumentType: 'Non-Gazetted E-Commerce Guideline',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'E-Commerce Advisory Removing "Health Drink" & "Energy Drink" Labels for Malt/Dairy Mixes (April 2024)',
    officialRef: 'FSSAI Advisory F.No. RCD-15001/12/2023-Regulatory-FSSAI (April 2, 2024)',
    issuedDate: '2024-04-02',
    effectiveDate: '2024-04-02',
    legalStatus: 'Active',
    summaryEn:
      'Non-gazetted directive ordering all e-commerce marketplaces to remove dairy-, cereal-, and malt-based beverage mixes from "Health Drinks" and "Energy Drinks" website categories.',
    summaryHi:
      'अप्रैल 2024 का गैर-राजपत्रित ई-कॉमर्स निर्देश: FSSA में "हेल्थ ड्रिंक" शब्द परिभाषित नहीं है—सभी ऑनलाइन वेबसाइटों को माल्ट/डेयरी ड्रिंक को "हेल्थ ड्रिंक" या "एनर्जी ड्रिंक" श्रेणी से हटाने का आदेश।',
    keyMandates: [
      'Clarifies that the term "Health Drink" is not defined or standardized anywhere under the FSS Act, 2006 or its Regulations.',
      'Restricts "Energy Drink" strictly to standardized caffeinated/carbonated water-based beverages.',
      'Directs all e-commerce portals to reclassify malt-based, dairy-based, and cereal-based drink mixes under accurate proprietary food categories so consumers are not misled.',
    ],
    ecommerceImpact:
      'Forced immediate UI taxonomy and category-tab restructuring across Amazon, Flipkart, Blinkit, Zepto, BigBasket, and JioMart.',
    legalEnforceabilityNote:
      'Issued as a non-gazetted Regulatory Compliance Advisory relying on Section 24 (Misleading Claims) and FSS (Advertising & Claims) Regulations, 2018.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-2024-100pct-juice',
    versionCode: 'ECOM-NG-004',
    instrumentType: 'Non-Gazetted Direction / Advisory',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'Directive Removing "100% Fruit Juice" Claims from Reconstituted Juice Packs & E-Commerce Listings',
    officialRef: 'FSSAI Direction dated June 3, 2024 (Non-Gazetted Statutory Direction)',
    issuedDate: '2024-06-03',
    effectiveDate: '2024-09-01',
    legalStatus: 'Active',
    summaryEn:
      'Non-gazetted direction barring FBOs and online marketplaces from advertising or titling reconstituted fruit juices as "100% Fruit Juice" when primary constituent is water plus concentrate.',
    summaryHi:
      'जून 2024 का गैर-राजपत्रित निर्देश: पानी और कॉन्संट्रेट से बने फलों के जूस के पैकेट व ई-कॉमर्स लिस्टिंग से "100% फ्रूट जूस" का दावा तुरंत हटाना अनिवार्य।',
    keyMandates: [
      'Prohibits "100% Fruit Juice" wording in product titles, A+ e-commerce banners, and physical cartons for reconstituted juices.',
      'Mandates printing "reconstituted" against the juice name in ingredients and "Sweetened juice" if added nutritive sweeteners exceed 15 g/kg.',
      'Requires online sellers to update digital packshots and product descriptions concurrently with packaging exhaustion deadlines.',
    ],
    ecommerceImpact:
      'Triggered catalogue-wide title and image updates across beverage brands on Blinkit, Instamart, Zepto, BigBasket, and Amazon.',
    legalEnforceabilityNote:
      'Issued as a non-gazetted Direction enforcing existing FSS (Advertising and Claims) Regulations, 2018.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-2024-a1-a2-withdrawn',
    versionCode: 'ECOM-NG-005',
    instrumentType: 'Withdrawn / Superseded Advisory',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'A1 / A2 Milk & Ghee Claims Removal Order (Aug 21, 2024) & Withdrawal Notice (Aug 26, 2024)',
    officialRef: 'FSSAI Advisory dated Aug 21, 2024 · Formally Withdrawn on Aug 26, 2024',
    issuedDate: '2024-08-21',
    effectiveDate: '2024-08-26',
    legalStatus: 'Withdrawn',
    summaryEn:
      'Notable non-gazetted e-commerce order that initially instructed platforms to delete all "A1/A2" milk, ghee, and butter claims, then was formally withdrawn 5 days later for wider consultation.',
    summaryHi:
      'अगस्त 2024 का चर्चित गैर-राजपत्रित आदेश: पहले ई-कॉमर्स पोर्टल्स को A1/A2 दूध व घी के दावे हटाने का निर्देश दिया गया, फिर 5 दिन बाद (26 अगस्त 2024) इसे हितधारक परामर्श हेतु वापस ले लिया गया।',
    keyMandates: [
      'Initial Aug 21, 2024 directive stated FSS milk standards do not differentiate A1/A2 beta-casein protein types and ordered immediate delisting of such claims on e-commerce sites.',
      'Formal Withdrawal Notice dated Aug 26, 2024 rescinded the advisory pending comprehensive scientific and industry stakeholder consultations.',
      'Demonstrates why platforms and legal teams must track live status of non-gazetted advisories separately from Gazetted Regulations.',
    ],
    ecommerceImpact:
      'Directly impacted D2C dairy brands and quick-commerce dairy catalogues nationwide; currently suspended/withdrawn pending formal rulemaking.',
    legalEnforceabilityNote:
      'WITHDRAWN non-gazetted advisory — no longer legally enforceable as of August 26, 2024, preserved here for legal audit trail.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-2024-shelf-life-30pct',
    versionCode: 'ECOM-NG-006',
    instrumentType: 'Non-Gazetted E-Commerce Guideline',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'E-Commerce & Quick-Commerce Shelf-Life Mandate (30% / 45 Days), Dark-Store Cold Chain & Separate Delivery',
    officialRef: 'FSSAI CEO Stakeholder Mandate (Nov 12, 2024) & Formal Advisory (Dec 3, 2024)',
    issuedDate: '2024-12-03',
    effectiveDate: '2024-12-03',
    legalStatus: 'Active',
    summaryEn:
      'High-impact non-gazetted directive enforcing a minimum 30% remaining shelf life (or at least 45 days before expiry) at delivery, separate food/non-food transit bags, and delivery-staff food hygiene training.',
    summaryHi:
      'दिसंबर 2024 का महत्वपूर्ण गैर-राजपत्रित ई-कॉमर्स आदेश: Blinkit, Zepto, Swiggy, Amazon आदि द्वारा डिलीवर किए जाने वाले पैक भोजन की कम से कम 30% या 45 दिन की शेल्फ-लाइफ शेष होनी चाहिए, और भोजन व केमिकल अलग-अलग डिलीवर होंगे।',
    keyMandates: [
      'Every packaged food item delivered via e-commerce/quick-commerce must have at least 30% remaining shelf life OR a minimum of 45 days prior to expiry at delivery.',
      'Food articles and non-food items (detergents, phenyl, household chemicals) MUST be carried and delivered separately to prevent chemical cross-contamination.',
      'Last-mile delivery riders must undergo food safety & hygiene training (FoSTaC); dark stores must maintain strict cold-chain logs for milk/dairy.',
      'Platforms must prominently display seller FSSAI license/registration numbers and Hygiene Ratings to consumers.',
    ],
    ecommerceImpact:
      'Actively enforced via State FDA surprise inspections of Blinkit, Zepto, Instamart, and BigBasket dark stores across Haryana (Gurugram/Faridabad), Maharashtra, Delhi, and Karnataka.',
    legalEnforceabilityNote:
      'Issued via executive CEO meeting minutes & formal non-gazetted Advisory (not a standalone fresh Gazette notification), yet actively enforced under existing Licensing Regulations and Section 30/38 inspection powers.',
    sourcePortal: 'pib.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-2024-claims-ors-mirror',
    versionCode: 'ECOM-NG-007',
    instrumentType: 'Non-Gazetted E-Commerce Guideline',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'Advisory Barring Unverified Online Claims, Non-WHO "ORS" Listings & Label-Listing Mismatches',
    officialRef: 'FSSAI E-Commerce Compliance Advisories (2024–2025 · Non-Gazetted)',
    issuedDate: '2024-11-12',
    effectiveDate: '2024-11-12',
    legalStatus: 'Active',
    summaryEn:
      'Non-gazetted enforcement directive requiring every online claim, SEO bullet, and banner on e-commerce listings to match the physical product label strictly, and restricting unauthorized "ORS" beverage naming.',
    summaryHi:
      'गैर-राजपत्रित निर्देश (2024-25): ई-कॉमर्स वेबसाइट पर लिखे सभी स्वास्थ्य व पोषण दावे वास्तविक पैकेट के लेबल से हूबहू मेल खाने चाहिए; WHO मानक के बिना पेय को "ORS" नाम से बेचना वर्जित है।',
    keyMandates: [
      'Online product descriptions, titles, and promotional banners cannot make nutritional, immunity, or therapeutic claims absent from the physical statutory label.',
      'Beverages not conforming to WHO/FSSAI Oral Rehydration Salts (ORS) osmolarity standards cannot be marketed or listed online as "ORS".',
      'Proprietary foods and caffeinated drinks must carry mandatory warning statements visibly on the product listing screen.',
    ],
    ecommerceImpact:
      'Holds e-commerce marketplaces jointly accountable for flagging misleading third-party seller listings and unsafe ORS lookalike drinks.',
    legalEnforceabilityNote:
      'Non-gazetted enforcement advisory grounded in Section 24 & Section 53 (up to Rs. 10 lakh penalty for misleading advertisements) of FSSA 2006.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/advisories.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'ecom-ng-sec16-5-operationalization',
    versionCode: 'ECOM-NG-008',
    instrumentType: 'Non-Gazetted Direction / Advisory',
    isGazetted: false,
    appliesToEcommerce: true,
    title: 'Section 16(5) Administrative Directions: Operationalizing Draft Rules & Extensions Without Gazette',
    officialRef: 'Section 16(5), Food Safety and Standards Act, 2006 · Recurring FSSAI Directions',
    issuedDate: '2025-06-01',
    effectiveDate: '2025-06-01',
    legalStatus: 'Active',
    summaryEn:
      'Legal explainer on how FSSAI routinely uses Section 16(5) non-gazetted directions to operationalize draft labelling rules, grant packaging-exhaustion extensions, and issue immediate marketplace advisories.',
    summaryHi:
      'धारा 16(5) के अंतर्गत गैर-राजपत्रित निर्देशों की कानूनी स्थिति: FSSAI बिना राजपत्र अधिसूचना के भी ड्राफ्ट नियमों को लागू करने, समय-सीमा बढ़ाने और ई-कॉमर्स पर त्वरित निर्देश जारी करने हेतु इसका उपयोग करता है।',
    keyMandates: [
      'Under Section 16(5) of FSSA, FSSAI may issue administrative directions to Commissioners of Food Safety and FBOs on matters of policy and operational compliance.',
      'Used frequently for compliance extensions (e.g., 2020 Labelling deadline extended to July 1, 2022), dark-store audits, and immediate deceptive-claim advisories.',
      'Unlike Gazetted Section 92 Regulations (which undergo public draft consultation and Parliamentary laying), non-gazetted directions can be revised or withdrawn rapidly (as seen in the Aug 2024 A1/A2 order).',
    ],
    ecommerceImpact:
      'Essential legal distinction for e-commerce compliance teams, Haryana FBOs, and citizen watchdogs verifying whether a rule is a Gazetted Regulation or a Section 16(5) Administrative Direction.',
    legalEnforceabilityNote:
      'Statutory governance explainer clarifying the boundary between Section 92 Gazetted Regulations and Section 16(5) Non-Gazetted Directions under FSSA 2006.',
    sourcePortal: 'fssai.gov.in',
    sourceUrl: 'https://www.fssai.gov.in/cms/directions.php',
    discoveredVia: 'Regulatory Chronology',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
];
