// Complete Structured RAG Corpus for ET (Consumer, Prime, B2B, ePaper),
// TOI (Consumer, TOI+, Cities, ETimes, Sports, Voices), Times Health+, and Times Marathon.
const CORPUS_META = {
  updatedAt: '2026-12-11',
  domains: ['et', 'toi', 'health', 'marathon'],
  totalSources: 28,
};

const CHUNKS = [
  // Independent summaries from the existing integration editorial reference library; not full or live articles.
  ...[],
  // ==================== ET & ET PRIME PLATFORM ====================
  {
    id: 'et-plans-pricing',
    domain: 'et',
    title: 'ET Prime Subscription Plans & Pricing',
    url: 'https://buy.indiatimes.com/ET/plans',
    keywords: ['et prime', 'price', 'pricing', 'cost', 'plan', '6+6', '1+1', '2+2', '2699', '3899', '6499', 'discount', '50%'],
    content:
      'ET Prime standard plans on buy.indiatimes.com/ET/plans feature 50% savings across three tenures: ' +
      '6+6 Months at Rs 225/month, billed at Rs 2,699; ' +
      '1+1 Year at Rs 162/month, billed at Rs 3,899; ' +
      '2+2 Years at Rs 135/month, billed at Rs 6,499. ' +
      'Mobile web entry is at https://m.economictimes.com/plans.cms. ' +
      'Academic edition (https://buy.indiatimes.com/ET/student): 1-Yr Rs 2,333, 3-Yr Rs 5,000, 5-Yr Rs 6,666. ' +
      'Leadership edition (https://buy.indiatimes.com/ET/women): 1-Yr Rs 3,199, 2-Yr Rs 4,999, 3-Yr Rs 5,999. ' +
      'Corporate & Campus group plans: https://buy.indiatimes.com/ET/corpcampusinfo.',
  },
  {
    id: 'et-benefits-tools',
    domain: 'et',
    title: 'ET Prime Market Tools & Editorial Benefits',
    url: 'https://buy.indiatimes.com/ET/plans',
    keywords: ['stock reports plus', 'alpha trades', 'bigbull', 'stock analyzer', 'market mood', 'stock talk', 'epaper', 'wealth edition', 'hbr', 'investment ideas'],
    content:
      'ET Prime includes Alpha Trades (SEBI-registered analyst picks), Stock Reports Plus (4,000+ companies), Stock Analyzer (30+ parameters), ' +
      'BigBull Portfolio, Market Mood, Stock Talk, Investment Ideas (6+ stories/day), ETPrime Exclusives (8+ stories/day, 1,500+ across 20+ sectors), ' +
      'Harvard Business Review Exclusives, The Economist stories, ET & TOI ePaper (PDF & Digital View), ET Wealth weekly guide, Story Gifting Credits, ' +
      'Investing & Wealth Masterclasses, and 90-95% fewer ads.',
  },
  {
    id: 'et-complimentary-bundles',
    domain: 'et',
    title: 'ET Prime Complimentary Cross-Property Subscriptions & Masterclasses',
    url: 'https://buy.indiatimes.com/ET/plans',
    keywords: ['complimentary', 'free', 'toi+', 'docubay', 'timeshealth', 'yoga', 'masterclass', 'cross-sell', 'bundle'],
    content:
      'ET Prime includes 1 Year complimentary TOI+ (worth Rs 799 to Rs 1,999), 1 Year complimentary Docubay (worth Rs 999), ' +
      'and 3 months of TimesHealth+ Daily Yoga free with a 1-year ET Prime plan, plus Masterclasses on Mutual Funds & ETFs, AI in Investing, International Investing, and Complete Wealth.',
  },
  {
    id: 'et-categories-verticals',
    domain: 'et',
    title: 'ET Prime Verticals, Content Categories & ET Wealth',
    url: 'https://economictimes.indiatimes.com/prime',
    keywords: ['categories', 'tech', 'markets', 'auto', 'aviation', 'corporate governance', 'pharma', 'energy', 'fintech', 'bfsi', 'et wealth', 'epaper'],
    content:
      'On economictimes.indiatimes.com/prime, ET Prime covers Tech & Startups, Markets, Auto + Aviation, Corporate Governance, ' +
      'Economy, Pharma & Healthcare, Energy, Infra, Fintech + BFSI, Environment, Telecom + OTT, Consumer, Prime Decoder, and Prime Vantage. ' +
      'Interlinked ET Wealth (https://economictimes.indiatimes.com/et-wealth) covers tax, ITR, insurance, mutual funds, NPS, and calculators.',
  },
  {
    id: 'et-platform-news-markets',
    domain: 'et',
    title: 'The Economic Times Complete Consumer Platform: Markets, Economy, Tech & News',
    url: 'https://economictimes.indiatimes.com/',
    keywords: ['economic times', 'markets', 'sensex', 'nifty', 'stocks', 'ipo', 'mutual funds', 'economy', 'rbi', 'india news', 'tech', 'startups', 'commodities', 'bonds'],
    content:
      'The Economic Times (https://economictimes.indiatimes.com/) spans Markets (https://economictimes.indiatimes.com/markets), ' +
      'Stocks & IPOs (https://economictimes.indiatimes.com/markets/stocks), Mutual Funds (https://economictimes.indiatimes.com/mf), ' +
      'Commodities & Bonds, Economy (https://economictimes.indiatimes.com/news/economy), India & World News (https://economictimes.indiatimes.com/news/india), ' +
      'Industry (https://economictimes.indiatimes.com/industry), Tech & Startups (https://economictimes.indiatimes.com/tech), ' +
      'Opinion, Panache, and ET ePaper (https://epaper.indiatimes.com/).',
  },
  {
    id: 'et-b2b-verticals',
    domain: 'et',
    title: 'ET B2B Platform: 26+ Industry Verticals & State Feeds',
    url: 'https://b2b.economictimes.indiatimes.com/',
    keywords: ['b2b', 'etauto', 'etbrandequity', 'etcio', 'etretail', 'ethealthworld', 'etenergyworld', 'etbfsi', 'ettelecom', 'etrealty', 'ethrworld', 'etgovernment', 'etenterpriseai', 'etlegalworld', 'etinfra'],
    content:
      'ET B2B (https://b2b.economictimes.indiatimes.com/) operates 26+ specialized industry portals read by 3M+ industry leaders: ' +
      'ETAuto, ETBrandEquity, ETEnergyWorld, ETRetail (https://retail.economictimes.indiatimes.com/), ETCIO, ETHRWorld, ETTravelWorld, ETHospitalityWorld, ' +
      'ETGovernment (https://government.economictimes.indiatimes.com/), ETHealthWorld, ETRealty, ETTelecom, ETLegalWorld, ETInfra, ETPharma, ETCFO, ETCISO, ' +
      'ETEducation, ETManufacturing, ETGCC, ETEntrepreneur, and ETEnterpriseAI, with dedicated RSS feeds at https://b2b.economictimes.indiatimes.com/rss.',
  },
  {
    id: 'et-rss-discovery',
    domain: 'et',
    title: 'ET Official RSS Feeds & Live Article Indexing Endpoints',
    url: 'https://economictimes.indiatimes.com/rss.cms',
    keywords: ['rss', 'feed', 'articles', 'live', 'top stories', 'latest', 'sitemap', 'topics'],
    content:
      'Official ET live article RSS feeds: Top Stories (https://economictimes.indiatimes.com/rssfeedstopstories.cms), ' +
      'Default/Latest (https://economictimes.indiatimes.com/rssfeedsdefault.cms), Markets (1977021501.cms), Stocks (2146842.cms), ' +
      'Commodities (1808152121.cms), Bonds (2146846.cms), News (1715249553.cms), India News (81582957.cms), ' +
      'Economy (1373380680.cms), Industry (13352306.cms), Energy (13358350.cms), Tech (13357270.cms), Wealth (837555174.cms), and Mutual Funds (359241701.cms).',
  },
  {
    id: 'et-faqs-policies',
    domain: 'et',
    title: 'ET Prime Policies, Payments, Trial, Refund & Access FAQs',
    url: 'https://buy.indiatimes.com/ET/plans',
    keywords: ['refund', 'cancel', 'trial', 'payment', 'upi', 'nri', 'international', 'print', 'invoice', 'renewal'],
    content:
      'ET Prime FAQ policies: No free trial on standard plans, and no refund once purchased. ' +
      'Accepted payment modes include cards and UPI with auto-renewal. ' +
      'Access works across desktop web, Android, and iOS, and is available internationally. Print newspaper home delivery is not included (digital ePaper is included).',
  },

  // ==================== TOI & TOI+ PLATFORM ====================
  {
    id: 'toi-plans-pricing',
    domain: 'toi',
    title: 'TOI+ Subscription Plans & Pricing',
    url: 'https://buy.indiatimes.com/TOI/plans',
    keywords: ['toi+', 'toi plus', 'times of india', 'price', 'pricing', '2599', '3899', '6499', '6+6', '1+1', '2+2'],
    content:
      'TOI+ plans on buy.indiatimes.com/TOI/plans offer 50% savings across three tenures: ' +
      '6+6 Months at Rs 217/month (was Rs 433/month), billed at Rs 2,599; ' +
      '1+1 Year at Rs 162/month (was Rs 325/month), billed at Rs 3,899; ' +
      '2+2 Years at Rs 135/month (was Rs 271/month), billed at Rs 6,499.',
  },
  {
    id: 'toi-benefits-tiers',
    domain: 'toi',
    title: 'TOI+ Membership Tiers, ePaper & Bundled ET Prime Access',
    url: 'https://timesofindia.indiatimes.com/toi-plus',
    keywords: ['toi+', 'toi epaper', 'etprime', '300+', 'newsletters', 'ad-free', '95% lesser ads', 'events', 'tiers'],
    content:
      'TOI+ tiers on timesofindia.indiatimes.com/toi-plus include TOI+, TOI+ & ePaper, and TOI+, ePaper & ETPrime. ' +
      'Benefits include 300+ exclusive TOI+ stories monthly, TOI ePaper (PDF and Digital View), 6 curated weekly newsletters, subscriber-exclusive events, and 95% fewer ads. ' +
      'Bundled TOI+ plans on buy.indiatimes.com/TOI/plans also include ETPrime membership, Stock Reports Plus (4,000+ companies), Big Bull Portfolio, ET ePaper, and ET Wealth Edition.',
  },
  {
    id: 'toi-platform-sections',
    domain: 'toi',
    title: 'The Times of India Complete Platform: India, World, Business, Sports, ETimes & Tech',
    url: 'https://timesofindia.indiatimes.com/',
    keywords: ['times of india', 'india', 'world', 'us', 'uk', 'nri', 'business', 'sports', 'cricket', 'entertainment', 'etimes', 'life style', 'science', 'environment', 'tech', 'education', 'auto', 'blogs', 'voices'],
    content:
      'The Times of India (https://timesofindia.indiatimes.com/) spans India News (/india), World News (/world, including US, UK, Europe, Middle East, China & NRI), ' +
      'Business (/business), Sports & Cricket (/sports), Entertainment & ETimes (/etimes), Life & Style (/life-style), ' +
      'Technology (/technology), Education (/education), Science, Environment, Auto, Astrology, TOI Voices & Opinion Blogs (/blogs), Games, Videos, and TOI ePaper (https://epaper.indiatimes.com/).',
  },
  {
    id: 'toi-city-editions',
    domain: 'toi',
    title: 'TOI 32+ City Editions & Regional Coverage',
    url: 'https://timesofindia.indiatimes.com/city',
    keywords: ['city', 'cities', 'delhi', 'mumbai', 'bengaluru', 'bangalore', 'hyderabad', 'chennai', 'kolkata', 'pune', 'ahmedabad', 'chandigarh', 'lucknow', 'jaipur', 'local news'],
    content:
      'TOI City Editions (https://timesofindia.indiatimes.com/city) cover 32+ Indian cities with dedicated sections and RSS feeds, ' +
      'including Delhi, Mumbai, Bengaluru, Hyderabad, Kolkata, Chennai, Pune, Ahmedabad, Chandigarh, Lucknow, Jaipur, Kochi, Patna, Bhopal, Nagpur, and Surat.',
  },
  {
    id: 'toi-rss-discovery',
    domain: 'toi',
    title: 'TOI Official RSS Feeds & Live Article Indexing Endpoints',
    url: 'https://timesofindia.indiatimes.com/rss.cms',
    keywords: ['rss', 'feed', 'articles', 'live', 'top stories', 'most recent', 'most read', 'most shared'],
    content:
      'Official TOI live article RSS feeds (https://timesofindia.indiatimes.com/rss.cms): Top Stories (rssfeedstopstories.cms), ' +
      'Most Recent 50 stories across all sections (rssfeedmostrecent.cms), Most Read (rssfeedmostread.cms), Most Shared (rssfeedmostshared.cms), ' +
      'India (-2128936835.cms), World (296589292.cms), US (30359486.cms), UK (2177298.cms), NRI (7098551.cms), Business (1898055.cms), ' +
      'Sports (4719148.cms), Cricket (54829575.cms), Entertainment/ETimes (1081479906.cms), Life & Style (2886704.cms), Science (65857041.cms), Environment (2647163.cms), Tech (66949542.cms), and TOI Voices (/blogs/feed/defaultrss).',
  },
  {
    id: 'toi-complimentary-account',
    domain: 'toi',
    title: 'TOI+ Complimentary Claims & Subscription Management',
    url: 'https://buy.indiatimes.com/TOI/complimentary',
    keywords: ['complimentary', 'claim', 'mysubscription', 'status', 'epaper', 'print', 'support'],
    content:
      'Users can claim complimentary TOI+ access at https://buy.indiatimes.com/TOI/complimentary ' +
      'and check active plan status, renewals, or invoices at https://buy.indiatimes.com/TOI/mysubscription. ' +
      'TOI+ is a digital-only subscription (includes digital TOI ePaper, not physical home newspaper delivery).',
  },

  // ==================== TIMES HEALTH+ ====================
  {
    id: 'health-yoga-program',
    domain: 'health',
    title: 'Times Health+ Online Daily Yoga Classes & Program Structure',
    url: 'https://timeshealthplus.com/TH/plans',
    keywords: ['times health+', 'times health', 'yoga', 'online yoga', 'batches', 'morning', 'evening', 'instructors', 'the yoga institute', 'surakshit goswami', 'apurva', 'shynee', 'sneha rathi'],
    content:
      'Times Health+ (timeshealthplus.com/TH/plans) offers daily 1-hour live online yoga and wellness sessions from home with flexible slot switching. ' +
      'Morning and evening batches run across multiple time slots, with daily class links and smart reminders via WhatsApp and email plus 24x7 support. ' +
      'Instructors include Apurva & Shynee, The Yoga Institute (105+ years legacy), Yogacharya Surakshit Goswami, Sneha Rathi, Vinita Sakpal, and Vinay Zende. ' +
      '1 year of ET Prime includes 3 months of TimesHealth+ Daily Yoga complimentary.',
  },
  {
    id: 'health-yoga-modules-audiences',
    domain: 'health',
    title: 'Times Health+ Yoga Modules, Practices & Target Audiences',
    url: 'https://timeshealthplus.com/TH/plans',
    keywords: ['pranayama', 'meditation', 'joint health', 'mobility', 'laughter yoga', 'spine', 'posture', 'working professionals', 'homemakers', 'senior citizens', 'students'],
    content:
      'Times Health+ sessions cover Daily Yoga Asana, Weekly Pranayama & Meditation, Joint Health & Mobility Bootcamp, ' +
      'Holistic Nutrition & Mindful Eating, Masterclass on Yogic Meditation & Inner Healing, Heart Health & Detox, ' +
      'Spine & Posture Reset, Mindfulness & Stress Release, Laughter Yoga, and Core & Stability + Balance. ' +
      'Built for Working Professionals, Homemakers, Senior Citizens, and Students.',
  },
  {
    id: 'health-diet-plans',
    domain: 'health',
    title: 'Times Health+ Personalised Diet Plans & Free Health Tools',
    url: 'https://timeshealthplus.com/TH/diet-plans',
    keywords: ['diet', 'dietitian', 'nutrition', 'weight loss', 'pcos', 'diabetes', 'thyroid', 'gut health', 'new mothers', '64/day', 'emi', 'bmi', 'calculator'],
    content:
      'Times Health+ Diet Plans (timeshealthplus.com/TH/diet-plans) provide dietitian-led nutrition built around home-cooked Indian food: ' +
      'plans start from Rs 64/day (up to 50% off, No Cost EMI on 3 & 6 months) with weekly 1-on-1 dietitian check-ins (Mon-Sat, 10 AM to 6 PM). ' +
      'Covers 16+ wellness goals including thyroid, weight loss, gut health, new mothers, PCOS, and diabetes, with 2,500+ Indian meal combinations across 80 regional cuisines and 1,200+ clients guided. ' +
      'Free tools include BMI check, calories & macros, diet-type quiz, diabetes risk check, PCOS symptom check, sleep cycle calculator, calories in Indian food, and meal swapper.',
  },
  {
    id: 'health-corporate-wellness',
    domain: 'health',
    title: 'Times Health+ Corporate Wellness & Dashboard',
    url: 'https://timeshealthplus.com/TH/corporate-wellness',
    keywords: ['corporate', 'workforce', 'roi', 'employees', 'b2b', 'sick days', 'productivity', 'dashboard'],
    content:
      'Times Health+ Corporate Wellness (timeshealthplus.com/TH/corporate-wellness and /TH/dashboard) brings daily yoga, therapeutic diet, and wellness counselling to workforces. ' +
      'Published benchmarks on timeshealthplus.com cite up to 3x ROI, 28% reduction in sick days, 33% increase in engagement, and 22% higher productivity.',
  },

  // ==================== TIMES MARATHON ====================
  {
    id: 'marathon-series-overview',
    domain: 'marathon',
    title: 'Times Internet Half Marathon 4-City Series & Categories',
    url: 'https://timeshealthplus.com/times-events/marathon',
    keywords: ['marathon', 'times marathon', 'half marathon', 'hyderabad', 'bengaluru', 'mumbai', 'delhi', '3k', '5k', '10k', '21k', '21.1k', 'corporate', 'group'],
    content:
      'Times Marathon (timeshealthplus.com/times-events/marathon) is a 4-city running series by Times Internet: ' +
      'Hyderabad Edition 2026, Bengaluru Edition 2026, Mumbai Edition 2027, and Delhi Edition 2027. ' +
      'Standard race categories are 3K, 5K, 10K, and 21.1K Half Marathon (timed events use timing chips and issue certified results and e-certificates). ' +
      'Group, corporate bulk bookings, and sponsorship inquiries are supported via the marathon portal.',
  },
  {
    id: 'marathon-bengaluru-2026',
    domain: 'marathon',
    title: 'Bengaluru Marathon 2026 (Dec 20, 2026) Passes & Pricing',
    url: 'https://timeshealthplus.com/times-events/marathon/bengaluru/2026',
    keywords: ['bengaluru', 'bangalore', 'dec 20', 'kanteerava', 'classic run', 'premium pass', '2118', '6342', 'price', 'ticket'],
    content:
      'Times Internet Bengaluru Marathon 2026 takes place on December 20, 2026 at Sree Kanteerava Stadium with 3km, 5km, 10km, and 21km distances (min age 14+ for 10K). ' +
      'Featured pass tiers on timeshealthplus.com/times-events/marathon/bengaluru/2026: ' +
      '10K Classic Run at Rs 2,118 + taxes (25% off Rs 2,824): timing chip, on-route support, e-certificate, refreshments, jersey, bib, and finisher medal. ' +
      '10K Premium Pass at Rs 6,342 GST included (50% off Rs 12,685): reserved parking, express bib collection, on-site physiotherapy, buffet breakfast, premium race kit, priority bag drop, separate start wave, and lounge access.',
  },
  {
    id: 'marathon-delhi-rules-prizes',
    domain: 'marathon',
    title: 'Delhi Half Marathon Reference: Cut-offs, Bib Expo & Prize Money',
    url: 'https://timeshealthplus.com/times-events/marathon/delhi/2026',
    keywords: ['delhi', 'national stadium', 'bib', 'expo', 'cut-off', 'cutoff', 'prize money', 'refund', 'transfer', '2k', 'timing chip', '3125', '2499', '1874', '1249'],
    content:
      'Delhi Half Marathon (timeshealthplus.com/times-events/marathon/delhi/2026, Major Dhyan Chand National Stadium; Delhi 2026 ran March 29, 2026 with Delhi Edition 2027 upcoming): ' +
      'Cut-off times: 21K Half Marathon 3h 30m, 10K 90 mins, 5K 60 mins, 2K Fun Run 60 mins (2K has no timing chip or prize money). ' +
      'Prize money (Men & Women separate): 21.1K Overall Rs 35,000 / Rs 25,000 / Rs 15,000 and Age Group Rs 20,000 / Rs 15,000 / Rs 10,000; ' +
      '10K Overall Rs 25,000 / Rs 15,000 / Rs 10,000 and Age Group Rs 15,000 / Rs 10,000 / Rs 5,000; ' +
      '5K Overall Rs 10,000 / Rs 7,600 / Rs 5,000 and Age Group Rs 7,500 / Rs 5,000 / Rs 2,500. ' +
      'Registrations are non-refundable and non-transferable; bib collection requires confirmation + valid ID (proxy allowed with ID copy + authorization letter). ' +
      'iFinish Delhi listing reference prices (ifinish.in/running/TIHM25): Half Marathon Rs 3,125, 10K Rs 2,499, 5K Rs 1,874, 2K Fun Run Rs 1,249.',
  },
  {
    id: 'marathon-hyderabad-articles',
    domain: 'marathon',
    title: 'Hyderabad Marathon Recap, Partners & Runner Training Guides',
    url: 'https://timeshealthplus.com/times-events/marathon/article/135770620',
    keywords: ['hyderabad', 'partners', 'training', '10k', 'first race', 'recovery', 'hydration', 'medical'],
    content:
      'Times Internet Half Marathon Hyderabad Edition wrapped up in late 2026 with 3K, 5K, 10K, and 21K distances, supported by hydration, nutrition, diagnostics, physiotherapy, and hospital partners. ' +
      'Interlinked runner guides on timeshealthplus.com/times-events/marathon cover choosing between 5K, 10K, and 21K, training for a first half marathon, race-day anxiety prep, and route medical station safety.',
  },

  // ==================== TELECALLING & CROSS-PLATFORM RULES ====================
  {
    id: 'telecalling-cross-sell-rules',
    domain: 'all',
    title: 'Assisted Sales & Telecalling Qualification, Compliance & Cross-Sell Rules',
    url: 'https://anchit-tandon.com/et-telecalling',
    keywords: ['telecalling', 'assisted sales', 'objection', 'payment', 'renewal', 'cross-sell', 'compliance', 'callback'],
    content:
      'Assisted sales telecalling guidelines across ET Prime, TOI+, Times Health+, and Times Marathon: ' +
      '1) Ask permission and qualify primary need (investing/markets, daily news/ePaper, yoga/diet wellness, or marathon running) before pitching price. ' +
      '2) For ET Prime / TOI+ cross-sell, verify existing entitlements first: 1-year ET Prime includes complimentary TOI+ and 3 months of TimesHealth+ Daily Yoga, and TOI+ higher plans include ETPrime. ' +
      '3) Payment and security compliance: direct customers to official checkout links (buy.indiatimes.com or timeshealthplus.com) and never ask for verification codes or payment credentials. ' +
      '4) State official non-refundable terms honestly.',
  },
];

module.exports = { CORPUS_META, CHUNKS };
