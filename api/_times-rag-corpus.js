// Complete Structured RAG Corpus for ET (Consumer, Prime, B2B, ePaper),
// TOI (Consumer, TOI+, Cities, ETimes, Sports, Voices), Times Health+, and Times Marathon.
const CORPUS_META = {
  updatedAt: '2026-12-18',
  domains: ['et', 'toi', 'health', 'marathon'],
  totalSources: 56,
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
    title: 'ET Prime Subscription Plans, Live Pricing & Eligibility',
    url: 'https://buy.indiatimes.com/ET/plans',
    sourceType: 'official-reference',
    keywords: ['et prime', 'price', 'pricing', 'cost', 'plan', 'billing', 'renewal', 'stock reports', 'alpha trades'],
    content: 'ET Prime subscription offers, prices, billing periods, renewal terms and eligibility can change by campaign. Use https://buy.indiatimes.com/ET/plans to verify the live offer before quoting a price or promising a benefit. The official page highlights premium business journalism, Stock Reports Plus, Alpha Trades, Harvard Business Review exclusives, ET and TOI ePaper, Wealth Edition and eligible partner benefits. Confirm the exact included benefits, billed amount, taxes, renewal and cancellation terms for the customer account. Academic, leadership, corporate and campus offers must be checked on their respective official pages before being recommended.',
  },
  {
    id: 'et-benefits-tools',
    domain: 'et',
    title: 'ET Prime Market Tools & Editorial Benefits',
    url: 'https://buy.indiatimes.com/ET/plans',
    sourceType: 'official-reference',
    keywords: ['stock reports plus', 'alpha trades', 'epaper', 'wealth edition', 'hbr', 'business journalism'],
    content: 'The official ET Prime page highlights Stock Reports Plus (4,000+ stock reports), Alpha Trades, Harvard Business Review exclusives, ET and TOI ePaper, Wealth Edition and additional editorial or partner benefits. Do not assume every tool, partner, ad reduction or masterclass is included in every plan. Verify the current offer and account entitlement.',
  },
  {
    id: 'et-complimentary-bundles',
    domain: 'et',
    title: 'ET Prime Complimentary Cross-Property Benefits',
    url: 'https://buy.indiatimes.com/ET/plans',
    sourceType: 'official-reference',
    keywords: ['complimentary', 'toi+', 'docubay', 'timeshealth', 'yoga', 'masterclass', 'cross-sell', 'bundle'],
    content: 'Some ET Prime offers may include complimentary TOI+, DocuBay, Times Health+ Daily Yoga or masterclasses. These benefits are offer-dependent. Confirm the current plan, duration, activation process and expiry date in the official checkout and customer account.',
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
    title: 'ET Prime Policies, Payments, Refund & Access FAQs',
    url: 'https://buy.indiatimes.com/ET/plans',
    sourceType: 'official-reference',
    keywords: ['refund', 'cancel', 'trial', 'payment', 'upi', 'nri', 'international', 'print', 'invoice', 'renewal'],
    content: 'ET Prime trial, refund, cancellation, payment, renewal, invoice and device-access policies must be checked in the current official FAQ and selected offer terms. Never promise a refund, trial, payment method or access entitlement unless the live terms confirm it.',
  },

  // ==================== TOI & TOI+ PLATFORM ====================
  {
    id: 'toi-plans-pricing',
    domain: 'toi',
    title: 'TOI+ Subscription Plans, Live Pricing & Eligibility',
    url: 'https://buy.indiatimes.com/TOI/plans',
    sourceType: 'official-reference',
    keywords: ['toi+', 'toi plus', 'times of india', 'price', 'pricing', 'billing', 'renewal', 'epaper', 'newsletter'],
    content: 'TOI+ offers, durations, prices, billing and renewal terms can change by campaign. Use https://buy.indiatimes.com/TOI/plans to verify the live offer and final billed amount before quoting a price. Check whether ePaper, ET Prime Elite or other partner benefits are included in the selected tier.',
  },
  {
    id: 'toi-benefits-tiers',
    domain: 'toi',
    title: 'TOI+ Membership Benefits & Partner Access',
    url: 'https://timesofindia.indiatimes.com/toi-plus',
    sourceType: 'official-reference',
    keywords: ['toi+', 'toi epaper', 'etprime', '300+', 'newsletters', 'events', 'tiers'],
    content: 'The official TOI+ page describes 300+ exclusive stories each month, subscriber-only events and six weekly newsletters. Higher offers may include TOI ePaper and an ET Prime Elite subscription. Confirm the selected tier, ad experience, included partner benefits, duration and renewal terms on the live plan page.',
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
    title: 'Times Health+ Online Yoga Classes & Programme Structure',
    url: 'https://timeshealthplus.com/TH/plans',
    sourceType: 'official-reference',
    keywords: ['times health+', 'times health', 'yoga', 'online yoga', 'batches', 'morning', 'evening', 'instructors', 'pranayama', 'meditation'],
    content: 'Times Health+ lists guided yoga and wellness programmes with instructor-led formats. Current instructors, session duration, available batches, class links, reminders and support hours must be checked on the live programme page. Eligible ET Prime offers may include a complimentary Times Health+ Daily Yoga period; verify the exact entitlement and expiry in the customer account.',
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
    title: 'Times Health+ Nutrition & Personalised Diet Programmes',
    url: 'https://timeshealthplus.com/TH/diet-plans',
    sourceType: 'official-reference',
    keywords: ['diet', 'dietitian', 'nutrition', 'weight loss', 'pcos', 'diabetes', 'thyroid', 'gut health', 'new mothers', 'emi', 'bmi', 'calculator'],
    content: 'Times Health+ nutrition and diet programmes are described on https://timeshealthplus.com/TH/diet-plans. Programme formats, pricing, discounts, EMI eligibility, check-in cadence, support hours and available goals can change. Verify the current offer and support scope on the official page. Do not quote archived prices or promise a medical outcome.',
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
    title: 'Times Marathon Event Hub & Edition-Specific Race Information',
    url: 'https://timeshealthplus.com/times-events/marathon',
    sourceType: 'official-reference',
    keywords: ['marathon', 'times marathon', 'half marathon', 'hyderabad', 'bengaluru', 'mumbai', 'delhi', '3k', '5k', '10k', '21k', '21.1k', 'corporate', 'group'],
    content: 'Times Marathon event editions, cities, dates, venues, race categories, registration windows and entry availability change. Use the official event hub https://timeshealthplus.com/times-events/marathon and select the specific edition before answering. Verify distances, cut-offs, minimum age, bib collection, fees, taxes, refund and transfer rules from that edition.',
  },

  {
    id: 'marathon-hyderabad-articles',
    domain: 'marathon',
    title: 'Hyderabad Marathon Historical Recap & Runner Guidance',
    url: 'https://timeshealthplus.com/times-events/marathon/article/135770620',
    sourceType: 'historical-reference',
    keywords: ['hyderabad', 'partners', 'training', '10k', 'first race', 'recovery', 'hydration', 'medical'],
    content: 'This is a historical Hyderabad event recap, not a current registration listing. Use it only for historical context. For upcoming events, dates, distances, cut-offs, fees and registration, consult the current official Marathon event hub and selected edition.',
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
      '2) For ET Prime / TOI+ cross-sell, verify existing entitlements first. Complimentary TOI+, Times Health+ or ET Prime partner benefits are offer-dependent and must be checked against the customer account and current official plan terms. ' +
      '3) Payment and security compliance: direct customers to official checkout links (buy.indiatimes.com or timeshealthplus.com) and never ask for verification codes or payment credentials. ' +
      '4) State official non-refundable terms honestly.',
  },
];

module.exports = { CORPUS_META, CHUNKS };
