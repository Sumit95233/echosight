import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'echosight_lang';

const STRINGS = {
  en: {
    brandSub: '3D Sentiment Intelligence',
    navHome: 'Dashboard',
    navSaved: 'History',
    apiLive: 'API Online',
    apiSyncing: 'Connecting',
    apiOffline: 'API Offline',
    exportBtn: 'Export CSV',
    retrainTitle: 'Retrain sentiment classifier on latest dataset',
    logout: 'Sign out',
    demoBadge: 'Demo',

    authTag: 'Neural Sentiment Engine',
    authTitleLine1: 'Real-Time 3D',
    authTitleLine2: 'Sentiment Intelligence',
    authDesc:
      'Analyze product reviews, social threads, raw text, or CSV exports inside an interactive 3D constellation powered by hybrid VADER + TF-IDF classification.',
    authCardLoginTag: 'Workspace Access',
    authCardSignupTag: 'New Workspace',
    authCardLoginTitle: 'Sign in to EchoSight',
    authCardSignupTitle: 'Create your account',
    authCardLoginSub: 'Launch your 3D sentiment console and saved reports.',
    authCardSignupSub: 'Deploy your workspace in seconds.',
    tabLogin: 'Sign In',
    tabSignup: 'Sign Up',
    fullNameLabel: 'Full name',
    fullNamePlaceholder: 'Alex Rivera',
    emailLabel: 'Work email',
    emailPlaceholder: 'you@company.com',
    passwordLabel: 'Password',
    passwordPlaceholderLogin: 'Enter your password',
    passwordPlaceholderSignup: 'Minimum 8 characters',
    submitLogin: 'Launch Dashboard',
    submitSignup: 'Create Account',
    demoBtn: 'Continue with Demo Account',
    pwWeak: 'Too short — minimum 8 characters',
    pwFair: 'Fair password',
    pwStrong: 'Strong password',
    copyCreds: 'Copy',
    copiedCreds: 'Copied',

    dashTag: 'Live Telemetry',
    dashTitle1: 'Sentiment Intelligence Console',
    dashSub:
      'Ingest product reviews, social feeds, raw text, or CSV datasets to map polarity, emotion drivers, and velocity in real time.',

    inputHeader: 'Ingestion Source',
    modeProduct: 'Product URL',
    modeSocial: 'Social Media',
    modeText: 'Paste Text',
    modeCsv: 'Upload CSV',
    productPlaceholder: 'https://www.apple.com/shop/buy-iphone/iphone-16-pro',
    socialPlaceholder: 'Enter brand, keyword, or hashtag (e.g. #AIJobs, iPhone 16)',
    textTitlePlaceholder: 'Analysis title (optional)',
    textPlaceholder:
      'Paste one review or post per line...\nFast shipping and exceptional build quality.\nBattery drains quickly after the latest update.',
    loadSampleLines: 'Load sample',
    downloadSampleCsv: 'Template CSV',
    csvDropTitle: 'Select or drop a CSV file',
    csvDropSub: 'Requires a text, review, or comment column. Optional: author, date.',
    qtyLabel: 'Limit',
    limitHint: 'If fewer items exist online, all available items are analyzed.',
    btnProduct: 'Analyze Reviews',
    btnSocial: 'Analyze Posts',
    btnText: 'Analyze Text',
    btnCsv: 'Upload & Analyze',
    presetsLabel: 'Quick presets:',
    presetIphone: 'iPhone 16 Pro',
    presetAi: '#AIJobs',
    presetSample: 'Sample Feedback',

    activeTag: 'Active Analysis',
    modeLive: 'Live Scrape',
    modeDemo: 'Fallback Demo',
    modeDirect: 'Direct Input',
    verdictLabel: 'Polarity Signal',
    verdictBullish: 'Strongly Positive',
    verdictLeaningPos: 'Moderately Positive',
    verdictNeutral: 'Neutral / Balanced',
    verdictLeaningNeg: 'Moderately Negative',
    verdictCritical: 'Strongly Negative',
    netScoreLabel: 'Net Sentiment Score',
    topEmotionLabel: 'Dominant Emotion',
    avgCompoundLabel: 'Avg Compound',
    copySummary: 'Copy Summary',
    summaryCopied: 'Report summary copied to clipboard.',

    kpiHeader: 'Key Metrics',
    kpiTotal: 'Total Analyzed',
    kpiPos: 'Positive',
    kpiNeu: 'Neutral',
    kpiNeg: 'Negative',
    kpiScore: 'Net Sentiment Score',
    kpiScoreRange: 'Scale: -100 to +100',

    trendTag: 'Time Series',
    trendTitle: 'Sentiment Trend',
    trendSubVol: 'Daily distribution across Positive, Neutral, and Negative mentions',
    trendSubScore: 'Daily average VADER compound score (-1.0 to +1.0)',
    btnVolume: 'Volume',
    btnScore: 'Score',
    pieTag: 'Distribution',
    pieTitle: 'Sentiment Breakdown',
    pieSub: 'Proportional polarity share and emotion classification',
    emotionsHeader: 'Emotion Vectors',
    kwTag: 'Feature Drivers',
    kwTitle: 'Keyword Drivers',
    kwSub: 'Click any term to filter records in the table below',
    posDrivers: 'Positive Drivers',
    posDriversSub: 'Frequent terms in positive mentions',
    negDrivers: 'Negative Drivers',
    negDriversSub: 'Frequent terms in negative mentions',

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

    histTag: 'Archive',
    histTitle: 'Analysis History',
    histSub: 'Reopen saved reports, export records as CSV, or remove outdated jobs.',
    histSync: 'Refresh',
    histSearch: 'Filter by source or type...',
    histEmptyTitle: 'No saved analyses',
    histEmptySub: 'Run an analysis from the Dashboard to persist results here.',
    histGoHome: 'Go to Dashboard',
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
  const [lang, setLang] = useState('en');
  const toggleLang = useCallback(() => setLang('en'), []);
  const value = useMemo(() => ({ lang, setLang, toggleLang, t: STRINGS.en }), [lang, toggleLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
