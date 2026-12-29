import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'echosight_lang';

const STRINGS = {
  en: {
    brandSub: 'Sentiment Intelligence',
    navHome: 'Overview',
    navSaved: 'History',
    apiLive: 'API Online',
    apiSyncing: 'Connecting',
    apiOffline: 'API Offline',
    exportBtn: 'Export CSV',
    retrainTitle: 'Retrain sentiment classifier on latest dataset',
    logout: 'Sign out',
    demoBadge: 'Demo',

    // Auth Page
    authTag: 'B2B Sentiment Analytics',
    authTitleLine1: 'Real-Time Sentiment Intelligence',
    authTitleLine2: 'for Product & Social Data',
    authDesc:
      'Ingest product reviews, social threads, raw text, or CSV exports to quantify polarity, keyword drivers, and daily sentiment velocity.',
    authCardLoginTag: 'Account Access',
    authCardSignupTag: 'New Workspace',
    authCardLoginTitle: 'Sign in to EchoSight',
    authCardSignupTitle: 'Create your account',
    authCardLoginSub: 'Access your overview, saved analyses, and CSV exports.',
    authCardSignupSub: 'Start analyzing product and social sentiment in seconds.',
    tabLogin: 'Sign In',
    tabSignup: 'Sign Up',
    fullNameLabel: 'Full name',
    fullNamePlaceholder: 'Alex Rivera',
    emailLabel: 'Work email',
    emailPlaceholder: 'you@company.com',
    passwordLabel: 'Password',
    passwordPlaceholderLogin: 'Enter your password',
    passwordPlaceholderSignup: 'At least 8 characters',
    submitLogin: 'Sign In',
    submitSignup: 'Create Account',
    demoBtn: 'Continue with Demo Account',
    pwWeak: 'Too short — minimum 8 characters',
    pwFair: 'Fair password',
    pwStrong: 'Strong password',
    copyCreds: 'Copy',
    copiedCreds: 'Copied',

    // Dashboard Header
    dashTag: 'Analytics Overview',
    dashTitle1: 'Sentiment Overview',
    dashSub:
      'Analyze customer reviews, social mentions, raw text, or CSV datasets with hybrid VADER + TF-IDF classification.',

    // Input Panel
    inputHeader: 'Data Source',
    modeProduct: 'Product URL',
    modeSocial: 'Social Query',
    modeText: 'Raw Text',
    modeCsv: 'CSV Upload',
    productPlaceholder: 'https://www.apple.com/shop/buy-iphone/iphone-16-pro',
    socialPlaceholder: 'Enter brand, keyword, or hashtag (e.g. #AIJobs, iPhone 16)',
    textTitlePlaceholder: 'Analysis title (optional)',
    textPlaceholder:
      'Paste one review or post per line...\nFast shipping and reliable build quality.\nBattery drains quickly after the latest update.',
    loadSampleLines: 'Load sample',
    downloadSampleCsv: 'Download template CSV',
    csvDropTitle: 'Select or drop a CSV file',
    csvDropSub: 'Requires a text, review, or comment column. Optional: author, date.',
    qtyLabel: 'Limit',
    btnProduct: 'Analyze Reviews',
    btnSocial: 'Analyze Posts',
    btnText: 'Analyze Text',
    btnCsv: 'Upload & Analyze',
    presetsLabel: 'Quick presets:',
    presetIphone: 'iPhone 16 Pro',
    presetAi: '#AIJobs',
    presetSample: 'Sample Feedback',

    // Active Summary Banner
    activeTag: 'Active Report',
    modeLive: 'Live Scrape',
    modeDemo: 'Fallback Demo',
    modeDirect: 'Direct Input',
    verdictLabel: 'Sentiment Signal',
    verdictBullish: 'Strongly Positive',
    verdictLeaningPos: 'Moderately Positive',
    verdictNeutral: 'Balanced / Neutral',
    verdictLeaningNeg: 'Moderately Negative',
    verdictCritical: 'Strongly Negative',
    netScoreLabel: 'Net Sentiment Score',
    topEmotionLabel: 'Dominant Emotion',
    avgCompoundLabel: 'Avg Compound',
    copySummary: 'Copy Summary',
    summaryCopied: 'Report summary copied to clipboard.',

    // KPI Cards
    kpiHeader: 'Key Metrics',
    kpiTotal: 'Total Analyzed',
    kpiPos: 'Positive',
    kpiNeu: 'Neutral',
    kpiNeg: 'Negative',
    kpiScore: 'Net Sentiment Score',
    kpiScoreRange: 'Scale: -100 to +100',

    // Charts
    trendTag: 'Time Series',
    trendTitle: 'Sentiment Trend',
    trendSubVol: 'Daily distribution across Positive, Neutral, and Negative mentions',
    trendSubScore: 'Daily average VADER compound score (-1.0 to +1.0)',
    btnVolume: 'Volume',
    btnScore: 'Score',
    pieTag: 'Distribution',
    pieTitle: 'Sentiment Breakdown',
    pieSub: 'Proportional polarity share and emotion classification',
    emotionsHeader: 'Emotion Signals',
    kwTag: 'Drivers',
    kwTitle: 'Keyword Drivers',
    kwSub: 'Select a keyword to filter the review table below',
    posDrivers: 'Positive Drivers',
    posDriversSub: 'Frequent terms in positive mentions',
    negDrivers: 'Negative Drivers',
    negDriversSub: 'Frequent terms in negative mentions',

    // Table
    tblTag: 'Records',
    tblTitle: 'Analyzed Items',
    tblShowing: 'Showing',
    tblOf: 'of',
    tblSearch: 'Search text, author, or keyword...',
    filterAll: 'All',
    filterPos: 'Positive',
    filterNeu: 'Neutral',
    filterNeg: 'Negative',
    sortNewest: 'Newest',
    sortConf: 'Confidence',
    sortPos: 'Most Positive',
    sortNeg: 'Most Negative',
    colAuthor: 'Author / Date',
    colText: 'Content',
    colMood: 'Sentiment',
    colFeeling: 'Emotion',
    colSure: 'Confidence',
    colScore: 'Compound',
    prev: 'Previous',
    next: 'Next',

    // History
    histTag: 'Archive',
    histTitle: 'Analysis History',
    histSub: 'Reopen previous reports, export records as CSV, or remove outdated jobs.',
    histSync: 'Refresh',
    histSearch: 'Filter by source or type...',
    histEmptyTitle: 'No saved analyses',
    histEmptySub: 'Run an analysis from the Overview tab to persist results here.',
    histGoHome: 'Go to Overview',
    openBtn: 'Open',
    confirmDel: 'Delete',
    cancelBtn: 'Cancel',

    moodMap: { Positive: 'Positive', Neutral: 'Neutral', Negative: 'Negative' },
    emotionMap: {
      Joy: 'Joy',
      Trust: 'Trust',
      Neutral: 'Neutral',
      Frustration: 'Frustration',
      Disappointment: 'Disappointment',
      Anger: 'Anger',
    },
  },
  hi: {
    brandSub: 'Sentiment Intelligence',
    navHome: 'Overview',
    navSaved: 'History',
    apiLive: 'API Online',
    apiSyncing: 'Connecting',
    apiOffline: 'API Offline',
    exportBtn: 'Export CSV',
    retrainTitle: 'Model ko latest dataset se retrain karein',
    logout: 'Sign out',
    demoBadge: 'Demo',

    authTag: 'B2B Sentiment Analytics',
    authTitleLine1: 'Real-Time Sentiment Intelligence',
    authTitleLine2: 'for Product & Social Data',
    authDesc:
      'Product reviews, social posts, raw text, ya CSV files analyze karein — polarity, keywords, aur daily sentiment trends turant dekhein.',
    authCardLoginTag: 'Account Access',
    authCardSignupTag: 'New Workspace',
    authCardLoginTitle: 'Sign in karein',
    authCardSignupTitle: 'Naya account banayein',
    authCardLoginSub: 'Apna overview, saved reports aur CSV exports access karein.',
    authCardSignupSub: 'Product aur social sentiment analyze karna shuru karein.',
    tabLogin: 'Sign In',
    tabSignup: 'Sign Up',
    fullNameLabel: 'Poora naam',
    fullNamePlaceholder: 'Sumit Raj',
    emailLabel: 'Work email',
    emailPlaceholder: 'you@company.com',
    passwordLabel: 'Password',
    passwordPlaceholderLogin: 'Password enter karein',
    passwordPlaceholderSignup: 'Kam se kam 8 characters',
    submitLogin: 'Sign In',
    submitSignup: 'Create Account',
    demoBtn: 'Continue with Demo Account',
    pwWeak: 'Minimum 8 characters chahiye',
    pwFair: 'Fair password',
    pwStrong: 'Strong password',
    copyCreds: 'Copy',
    copiedCreds: 'Copied',

    dashTag: 'Analytics Overview',
    dashTitle1: 'Sentiment Overview',
    dashSub: 'Customer reviews, social mentions, raw text, ya CSV upload se hybrid VADER + TF-IDF analysis chalayein.',

    inputHeader: 'Data Source',
    modeProduct: 'Product URL',
    modeSocial: 'Social Query',
    modeText: 'Raw Text',
    modeCsv: 'CSV Upload',
    productPlaceholder: 'https://www.apple.com/shop/buy-iphone/iphone-16-pro',
    socialPlaceholder: 'Brand, keyword ya hashtag likhein (jaise #AIJobs, iPhone 16)',
    textTitlePlaceholder: 'Report title (optional)',
    textPlaceholder: 'Har line me ek review paste karein...\nFast delivery aur reliable build quality.\nUpdate ke baad battery jaldi drain ho rahi hai.',
    loadSampleLines: 'Load sample',
    downloadSampleCsv: 'Template CSV',
    csvDropTitle: 'CSV file select ya drop karein',
    csvDropSub: 'Column required: text, review, ya comment. Optional: author, date.',
    qtyLabel: 'Limit',
    btnProduct: 'Analyze Reviews',
    btnSocial: 'Analyze Posts',
    btnText: 'Analyze Text',
    btnCsv: 'Upload & Analyze',
    presetsLabel: 'Quick presets:',
    presetIphone: 'iPhone 16 Pro',
    presetAi: '#AIJobs',
    presetSample: 'Sample Feedback',

    activeTag: 'Active Report',
    modeLive: 'Live Scrape',
    modeDemo: 'Fallback Demo',
    modeDirect: 'Direct Input',
    verdictLabel: 'Sentiment Signal',
    verdictBullish: 'Strongly Positive',
    verdictLeaningPos: 'Moderately Positive',
    verdictNeutral: 'Balanced / Neutral',
    verdictLeaningNeg: 'Moderately Negative',
    verdictCritical: 'Strongly Negative',
    netScoreLabel: 'Net Sentiment Score',
    topEmotionLabel: 'Dominant Emotion',
    avgCompoundLabel: 'Avg Compound',
    copySummary: 'Copy Summary',
    summaryCopied: 'Report summary clipboard par copy ho gayi.',

    kpiHeader: 'Key Metrics',
    kpiTotal: 'Total Analyzed',
    kpiPos: 'Positive',
    kpiNeu: 'Neutral',
    kpiNeg: 'Negative',
    kpiScore: 'Net Sentiment Score',
    kpiScoreRange: 'Scale: -100 to +100',

    trendTag: 'Time Series',
    trendTitle: 'Sentiment Trend',
    trendSubVol: 'Har din ka Positive, Neutral aur Negative volume',
    trendSubScore: 'Daily average VADER compound score (-1.0 se +1.0)',
    btnVolume: 'Volume',
    btnScore: 'Score',
    pieTag: 'Distribution',
    pieTitle: 'Sentiment Breakdown',
    pieSub: 'Polarity share aur emotion classification',
    emotionsHeader: 'Emotion Signals',
    kwTag: 'Drivers',
    kwTitle: 'Keyword Drivers',
    kwSub: 'Keyword par click karke neeche table filter karein',
    posDrivers: 'Positive Drivers',
    posDriversSub: 'Positive mentions ke top keywords',
    negDrivers: 'Negative Drivers',
    negDriversSub: 'Negative mentions ke top keywords',

    tblTag: 'Records',
    tblTitle: 'Analyzed Items',
    tblShowing: 'Showing',
    tblOf: 'of',
    tblSearch: 'Text, author ya keyword search karein...',
    filterAll: 'All',
    filterPos: 'Positive',
    filterNeu: 'Neutral',
    filterNeg: 'Negative',
    sortNewest: 'Newest',
    sortConf: 'Confidence',
    sortPos: 'Most Positive',
    sortNeg: 'Most Negative',
    colAuthor: 'Author / Date',
    colText: 'Content',
    colMood: 'Sentiment',
    colFeeling: 'Emotion',
    colSure: 'Confidence',
    colScore: 'Compound',
    prev: 'Previous',
    next: 'Next',

    histTag: 'Archive',
    histTitle: 'Analysis History',
    histSub: 'Purani reports kholein, CSV export karein, ya delete karein.',
    histSync: 'Refresh',
    histSearch: 'Source ya type filter karein...',
    histEmptyTitle: 'No saved analyses',
    histEmptySub: 'Overview tab se analysis run karein to history yahan dikhegi.',
    histGoHome: 'Go to Overview',
    openBtn: 'Open',
    confirmDel: 'Delete',
    cancelBtn: 'Cancel',

    moodMap: { Positive: 'Positive', Neutral: 'Neutral', Negative: 'Negative' },
    emotionMap: {
      Joy: 'Joy',
      Trust: 'Trust',
      Neutral: 'Neutral',
      Frustration: 'Frustration',
      Disappointment: 'Disappointment',
      Anger: 'Anger',
    },
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next = prev === 'en' ? 'hi' : 'en';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: STRINGS[lang] || STRINGS.en,
    }),
    [lang, toggleLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
