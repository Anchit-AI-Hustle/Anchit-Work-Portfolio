// Complete Structured RAG Corpus for ET (Consumer, Prime, B2B, ePaper),
// TOI (Consumer, TOI+, Cities, ETimes, Sports, Voices), Times Health+, and Times Marathon.
const CORPUS_META = {
  updatedAt: '2026-12-11',
  domains: ['et', 'toi', 'health', 'marathon'],
  totalSources: 58,
};

const CHUNKS = [
  // Independent summaries from the existing integration editorial reference library; not full or live articles.
  ...[
  {
    "domain": "et",
    "title": "10 must-do financial tasks you can plan from April 1, 2026, in new financial year: Save income tax, buy insurance policy, plan for retirement & more",
    "url": "https://economictimes.indiatimes.com/wealth/invest/10-must-do-financial-tasks-you-need-to-complete-in-new-financial-year-fy-26-27/articleshow/129941507.cms",
    "content": "ET Wealth sets out ten financial-year planning tasks, including employer declarations, insurance review, KYC and nomination updates.",
    "id": "editorial-reference-0",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "Your parents are getting older. This 7-step financial checklist could save your family years of stress and conflict",
    "url": "https://economictimes.indiatimes.com/wealth/plan/your-parents-are-getting-older-this-7-step-financial-checklist-could-save-your-family-years-of-stress-and-conflict/slideshow/131925106.cms",
    "content": "The seven-part slideshow covers family conversations, financial records, legal authority and preparedness for ageing parents.",
    "id": "editorial-reference-1",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "AI is changing investment research. Are investors ready to use it well?",
    "url": "https://economictimes.indiatimes.com/industry/services/education/ai-is-changing-investment-research-are-investors-ready-to-use-it-well/articleshow/136413645.cms",
    "content": "The article discusses AI-assisted investment research and evaluating information with judgement.",
    "id": "editorial-reference-2",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "ETMarkets Smart Talk | India's retail investing boom is structural, 40 crore demat accounts possible in 10 years: Sandeep Nayak",
    "url": "https://economictimes.indiatimes.com/markets/expert-view/etmarkets-smart-talk-indias-retail-investing-boom-is-structural-40-crore-demat-accounts-possible-in-10-years-sandeep-nayak/articleshow/132407187.cms",
    "content": "An interview discussing long-term retail participation and the role of research. No financial product is promoted here.",
    "id": "editorial-reference-3",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "Fixed deposit outlook after the December RBI decision",
    "url": "https://economictimes.indiatimes.com/wealth/save/rbi-mpc-repo-rate-hike-decision-good-days-for-fd-investors-are-back-high-rate-cycle-likely-to-continue-how-depositors-will-benefit/articleshow/136419805.cms",
    "content": "The article discusses possible implications of the December monetary policy decision for deposit rates.",
    "id": "editorial-reference-4",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "Revised lending rates at PNB and Bank of India",
    "url": "https://economictimes.indiatimes.com/wealth/borrow/pnb-and-bank-of-india-hike-mclr-from-december-1-2026-check-revised-lending-rates/articleshow/136324340.cms",
    "content": "ET reports on revised benchmark lending rates from December 1.",
    "id": "editorial-reference-5",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "Capital gains on debt funds and bonds: 2026 tax changes",
    "url": "https://economictimes.indiatimes.com/wealth/tax/capital-gains-on-debt-funds-and-bonds-updated-what-changes-for-fy-202627/articleshow/135726414.cms",
    "content": "The report discusses how tax treatment varies according to the type of fund and acquisition or redemption dates.",
    "id": "editorial-reference-6",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "Motor insurance rules from December 15",
    "url": "https://economictimes.indiatimes.com/wealth/insure/new-motor-insurance-rules-from-december-15-why-your-family-may-not-be-covered-unless-you-opt-for-the-right-add-ons/articleshow/135808453.cms",
    "content": "The article describes forthcoming motor policy structure changes and the importance of checking coverage.",
    "id": "editorial-reference-7",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "Rethinking real estate portfolios",
    "url": "https://economictimes.indiatimes.com/wealth/real-estate/is-it-time-for-indias-hnis-and-uhnis-to-rethink-their-real-estate-portfolios/articleshow/135291592.cms",
    "content": "An opinion piece explores how wealthy households evaluate different property holdings.",
    "id": "editorial-reference-8",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "et",
    "title": "December monetary policy: implications for mutual funds",
    "url": "https://economictimes.indiatimes.com/mf/analysis/rbi-mpc-outcome-experts-decode-what-the-50-basis-point-rate-hike-means-for-mutual-fund-investors/articleshow/136453973.cms",
    "content": "ET reports expert views on the impact of the policy decision on different types of funds.",
    "id": "editorial-reference-9",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Himachal to launch free doorstep healthcare for elderly on Dec 11",
    "url": "https://timesofindia.indiatimes.com/city/chandigarh/himachal-to-launch-free-doorstep-healthcare-for-elderly-on-dec-11/articleshow/136432485.cms",
    "content": "Himachal Pradesh announced a home-based healthcare programme for eligible older residents and people with serious illnesses. Read the publisher for programme details.",
    "publishedAt": "4 Dec 2026",
    "id": "editorial-reference-10",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "The classic 60-minute rule before bed: Small habits that may improve your sleep",
    "url": "https://timesofindia.indiatimes.com/etimes/wellness/the-classic-60-minute-rule-before-bed-small-habits-that-may-improve-your-sleep/articleshow/136368680.cms",
    "content": "The article discusses winding down before bedtime, including reducing screen exposure and finishing work earlier.",
    "publishedAt": "2 Dec 2026",
    "id": "editorial-reference-11",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Psychology says grandparents who give you money before you leave are showing love through a little tradition passed down through generations",
    "url": "https://timesofindia.indiatimes.com/life-style/people/psychology-says-grandparents-who-give-you-money-before-you-leave-are-showing-love-through-a-little-tradition-passed-down-through-generations/articleshow/136329404.cms",
    "content": "TOI discusses affectionate family rituals that connect generations.",
    "publishedAt": "2 Dec 2026",
    "id": "editorial-reference-12",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "The leave request that starts with 'I need just one day' and becomes a five-day break: Psychology says employees who turn one day of leave into a five-day holiday may be doing more than smart calendar planning; why strategically combining weekends, public holidays and paid leave makes time off feel more rewarding",
    "url": "https://timesofindia.indiatimes.com/etimes/work-career/the-leave-request-that-starts-with-i-need-just-one-day-and-becomes-a-five-day-break-psychology-says-employees-who-turn-one-day-of-leave-into-a-five-day-holiday-may-be-doing-more-than-smart-calendar-planning-why-strategically-combining-weekends-public-holidays-and-paid-leave-makes-time-off-feel-more-rewarding/articleshow/136455978.cms",
    "content": "TOI examines how combining days off can make rest feel more rewarding.",
    "publishedAt": "5 Dec 2026",
    "id": "editorial-reference-13",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Why NRIs plan for their parents’ care and we do not",
    "url": "https://timesofindia.indiatimes.com/life-style/parenting/moments/why-nris-plan-for-their-parents-care-and-we-do-not/articleshow/128471865.cms",
    "content": "A physician discusses the importance of structured, proactive care for ageing parents, including regular monitoring and medical oversight.",
    "publishedAt": "17 Feb 2026, 22:05 IST",
    "id": "editorial-reference-14",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Struggling to focus? A neurologist shares 5 simple, science-backed ways to train your brain",
    "url": "https://timesofindia.indiatimes.com/life-style/people/struggling-to-focus-a-neurologist-shares-5-simple-science-backed-ways-to-train-your-brain/photostory/133972910.cms",
    "content": "A neurologist discusses concentration habits, including reducing task switching and managing distractions.",
    "publishedAt": "9 Sep 2026",
    "id": "editorial-reference-15",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Water supply to remain disrupted in several NDMC areas on Dec 7-8",
    "url": "https://timesofindia.indiatimes.com/city/delhi/water-supply-to-remain-disrupted-in-several-ndmc-areas-on-dec-7-8/articleshow/136462204.cms",
    "content": "The Delhi Jal Board maintenance work is expected to disrupt water supply in several NDMC areas on December 7 and 8.",
    "publishedAt": "5 Dec 2026",
    "id": "editorial-reference-16",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Parliament winter session likely to be held between December 21 & 30",
    "url": "https://timesofindia.indiatimes.com/india/parliament-winter-session-likely-to-be-held-between-december-21-30/articleshow/136468295.cms",
    "content": "TOI reports the proposed dates of the parliamentary winter session.",
    "publishedAt": "5 Dec 2026",
    "id": "editorial-reference-17",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Shopping, check-ups, hosp visits, company: How eldercare firms have seniors covered",
    "url": "https://timesofindia.indiatimes.com/toi-plus/society-culture/shopping-check-ups-hosp-visits-company-how-eldercare-firms-have-seniors-covered/articleshow/136212381.cms",
    "content": "The report describes professional eldercare services for independent older people. No Parwah prompt: the reader may be looking to hire professional care, which Parwah does not provide.",
    "publishedAt": "27 Nov 2026",
    "id": "editorial-reference-18",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "From Botswana to Kazakhstan, CP sways to sound of music",
    "url": "https://timesofindia.indiatimes.com/city/delhi/from-botswana-to-kazakhstan-cp-sways-to-sound-of-music/articleshow/136460962.cms",
    "content": "The international dance and music festival brings artists to Delhi from several countries.",
    "publishedAt": "4 Dec 2026",
    "id": "editorial-reference-19",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "US launches audit of H-1B and PERM programmes",
    "url": "https://timesofindia.indiatimes.com/world/us/us-launches-nationwide-audit-of-h-1b-and-perm-programmes-amid-concerns-over-visa-fraud-hiring-practices/articleshow/136478044.cms",
    "content": "The report covers a US Department of Labor review of employment-based immigration programmes.",
    "publishedAt": "5 Dec 2026",
    "id": "editorial-reference-20",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "India announce squads for Sri Lanka series",
    "url": "https://timesofindia.indiatimes.com/sports/cricket/news/sanju-samson-dropped-kl-rahul-named-vice-captain-as-india-announce-squads-for-sri-lanka-series/articleshow/136456069.cms",
    "content": "India named squads for the December home limited-overs series. The report discusses selection changes.",
    "publishedAt": "4 Dec 2026",
    "id": "editorial-reference-21",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Winter health habits: 5 everyday mistakes, from drinking less water to skipping exercise, that may affect immunity, energy levels, sleep and overall well-being",
    "url": "https://timesofindia.indiatimes.com/health/winter-health-habits-5-everyday-mistakes-from-drinking-less-water-to-skipping-exercise-that-may-affect-immunity-energy-levels-sleep-and-overall-well-being/photostory/136007421.cms",
    "content": "The article discusses hydration, activity and routine changes during colder months.",
    "publishedAt": "2 Dec 2026",
    "id": "editorial-reference-22",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "4 subtle signs you might be suffering from high-functioning anxiety: When being productive comes with constant battle with stress",
    "url": "https://timesofindia.indiatimes.com/etimes/wellness/4-subtle-signs-you-might-be-suffering-from-high-functioning-anxiety-when-being-productive-comes-with-constant-battle-with-stress/photostory/136395329.cms",
    "content": "The article discusses anxiety symptoms and the importance of not dismissing persistent distress. No product promotion is shown on symptom-focused coverage.",
    "publishedAt": "3 Dec 2026",
    "id": "editorial-reference-23",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Google's December 2026 Android and Pixel update",
    "url": "https://timesofindia.indiatimes.com/technology/tech-news/google-rolling-out-android-pixel-update-for-december-2026-features-eligible-devices-and-more/articleshow/136433574.cms",
    "content": "The report covers the December update for supported Pixel phones and new Android features.",
    "publishedAt": "4 Dec 2026",
    "id": "editorial-reference-24",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Studying for hours but forgetting everything? 7 proven techniques to improve memory and retain more",
    "url": "https://timesofindia.indiatimes.com/education/news/studying-for-hours-but-forgetting-everything-7-proven-techniques-to-improve-memory-and-retain-more/articleshow/135926373.cms",
    "content": "The education article discusses active recall, spaced practice and short breaks during study.",
    "publishedAt": "17 Nov 2026",
    "id": "editorial-reference-25",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "December School Holidays 2026: Check state-wise school closure dates in Bihar, Jharkhand and Uttar Pradesh",
    "url": "https://timesofindia.indiatimes.com/education/news/december-school-holidays-2026-check-state-wise-school-closure-dates-in-bihar-jharkhand-and-uttar-pradesh/articleshow/136261187.cms",
    "content": "TOI reports school closure schedules and possible weather-related changes.",
    "publishedAt": "29 Nov 2026",
    "id": "editorial-reference-26",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Top news audio briefing, 5 December",
    "url": "https://timesofindia.indiatimes.com/top-news-now/top-news-audio-briefing-05-dec-2026-10-am/amp_videoshow/136470874.cms",
    "content": "TOI's morning audio news roundup. Audio playback is not included in this independent prototype.",
    "publishedAt": "5 Dec 2026",
    "id": "editorial-reference-27",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Why children need life skills early",
    "url": "https://timesofindia.indiatimes.com/life-style/parenting/moments/why-children-need-life-skills-early-experts-explain-why-emotional-and-financial-skills-cannot-wait/articleshow/135872982.cms",
    "content": "Experts discuss children's emotional, social and financial skills and the role of parents.",
    "publishedAt": "16 Nov 2026",
    "id": "editorial-reference-28",
    "sourceType": "editorial-snapshot",
    "keywords": []
  },
  {
    "domain": "toi",
    "title": "Parents are choosing more time with their teenagers",
    "url": "https://timesofindia.indiatimes.com/life-style/parenting/teen/explained-what-is-the-teen-ternity-trend-and-why-some-parents-are-following-it/articleshow/132534376.cms",
    "content": "The article examines parents prioritising time and steady emotional connection during adolescence.",
    "publishedAt": "21 Jul 2026",
    "id": "editorial-reference-29",
    "sourceType": "editorial-snapshot",
    "keywords": []
  }
],
  // ==================== ET & ET PRIME PLATFORM ====================
  {
    id: 'et-plans-pricing',
    domain: 'et',
    title: 'ET Prime Subscription Plans & Pricing',
    url: 'https://buy.indiatimes.com/ET/plans',
    keywords: ['et prime', 'price', 'pricing', 'cost', 'plan', '6+6', '1+1', '2+2', '2699', '3899', '6499', 'discount', '50%'],
    content:
      'ET Prime annual membership tiers on buy.indiatimes.com/ET/plans (reference offers, 50% off): ' +
      'Essential ET Prime at Rs 250/month (billed Rs 2,999 annually); ' +
      'Most Popular ET Prime + AI Edge at Rs 417/month (billed Rs 4,999 annually); ' +
      'Complete Access ET Prime + AI Edge + The Economist at Rs 583/month (billed Rs 6,999 annually). ' +
      'Multi-year tenure bundles (1-Yr, 3-Yr, 5-Yr) and legacy BOGO tenures (6+6M Rs 2,699, 1+1Y Rs 3,899, 2+2Y Rs 6,499) vary by campaign. ' +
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
