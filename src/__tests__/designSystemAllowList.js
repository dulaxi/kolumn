// Shared allow-list for the design-system guards (type roles, radius, …).
// Each entry exempts one value in one file from one rule:
//   { file, rule, value, reason }
//   file   — path under src/ (e.g. 'components/ui/Avatar.jsx')
//   rule   — which guard: 'type-size' (raw text size or inline fontSize),
//            'radius', 'colour' (hex/rgb/hsl literal), 'leading'
//            (leading-[<n>]), 'spacing' (p/m/gap/space-[<n>]),
//            'inline-style' (literal lineHeight / colour keyword in
//            style={{}}), 'native-control' (<textarea, <select,
//            type="checkbox" outside components/ui/)
//   value  — the exact token allowed in that file (a class such as
//            'text-[10px]', a colour such as '#C2D64A', a property such as
//            'fontSize' / 'lineHeight', or '<textarea' / 'type="checkbox"')
//   reason — why it stays; who decided and when
// Later tasks extend this list; never add an entry without a reason.

const AVATAR = 'avatar initials exception, owner 2026-12-09'
const HERO_MOCK = 'animated mock; owner pick 13 covered the greeting only'
const VIOLATION = 'violation — fix pending owner pick'
const AI = 'parked AI file'
const TASK_6 = 'swapped in Task 6'
const KLAY = 'Klay sprite palette; Klay art frozen (klayFrozen.test.js)'
const LOGO = 'brand mark artwork: the lime/olive pixel K, same in both themes'
const PALETTE = 'palette data: workspace/profile swatch hexes (each beside its token or stored legacy value) and the dashboard chart segment palette'
const WINDOW = 'macOS window-chrome mock (traffic lights) in a landing demo'
const THIRD_PARTY = 'third-party app mock on the landing page (Slack / meeting transcript / Gmail colours)'
const GOOGLE = "Google 'G' logo brand colours"
const LANDING = 'landing marketing art (light-only): Kolumn ink/olive and shadows in demo mocks'
const HERO = 'landing hero animation: a mock of the app at marketing scale (light-only)'
const MARKETING = 'marketing surface (light-only, outside the app scale); review in a marketing pass'
const SANDBOX = 'dev-only OG-image sandbox renders the lockup at sample sizes'

// One entry per value: many('a.jsx', 'colour', ['#fff', '#000'], WHY)
const many = (file, rule, list, reason) => list.map((value) => ({ file, rule, value, reason }))

export const ALLOW_LIST = [
  // Avatar initials in 20–26px circles are 9–10px (claude.ai's 20px avatar
  // uses 9px). Task 1 row 22.
  { file: 'components/ui/Avatar.jsx', rule: 'type-size', value: 'text-[9px]', reason: AVATAR },
  { file: 'components/ui/Avatar.jsx', rule: 'type-size', value: 'text-[10px]', reason: AVATAR },
  { file: 'components/board/CardVisual.jsx', rule: 'type-size', value: 'text-[9px]', reason: AVATAR },
  { file: 'components/board/CardVisual.jsx', rule: 'type-size', value: 'text-[10px]', reason: AVATAR },
  { file: 'components/board/PresenceBar.jsx', rule: 'type-size', value: 'text-[9px]', reason: AVATAR },
  { file: 'components/board/cardDetail/AssigneePicker.jsx', rule: 'type-size', value: 'text-[9px]', reason: AVATAR },
  { file: 'components/board/cardDetail/AssigneePicker.jsx', rule: 'type-size', value: 'text-[10px]', reason: AVATAR },
  { file: 'components/landing/HeroAnimation.jsx', rule: 'type-size', value: 'text-[10px]', reason: AVATAR },
  { file: 'pages/LandingPage.jsx', rule: 'type-size', value: 'text-[10px]', reason: AVATAR },

  // HeroAnimation's inline clamp sizes (Task 1 row 13). The animation is
  // a mock of the app at marketing scale.
  { file: 'components/landing/HeroAnimation.jsx', rule: 'type-size', value: 'fontSize', reason: HERO_MOCK },

  // Inline font sizes that size a glyph or a mark, not text.
  { file: 'utils/toast.js', rule: 'type-size', value: 'fontSize', reason: 'react-hot-toast style object (14px = text-body) and an 18px icon glyph; not a class surface' },
  { file: 'components/board/DynamicIcon.jsx', rule: 'type-size', value: 'fontSize', reason: 'emoji icon sized to the icon box, not text' },
  { file: 'components/layout/KolumnLockup.jsx', rule: 'type-size', value: 'fontSize', reason: 'logo wordmark sized to the lockup, not text' },
  { file: 'store/boardStore/helpers.js', rule: 'type-size', value: 'font-size', reason: 'Phosphor undo-icon glyph in a DOM-built toast button, not text' },
  { file: 'pages/AssetPreviewSandbox.jsx', rule: 'type-size', value: 'fontSize', reason: 'dev-only OG-image sandbox renders the lockup at sample sizes' },

  // ---- colour (Task 5) -------------------------------------------------
  ...many('components/klay/engine.js', 'colour', [
    '#8BA32E', '#C2D64A', '#617023', '#A8969E', '#8F8088', '#1B1B18', '#EDEFE2', '#C2566E', '#33303B',
    '#5B8FD1', '#2E4F7A', '#FDFBF7', '#D4A843', '#C27A4A', '#E0DBD5', '#C4BFB8', '#5C5C57', '#1A5DBA', '#DCEBF9',
  ], KLAY),
  ...many('components/layout/KolumnLogo.jsx', 'colour', ['#C2D64A', '#8BA32E'], LOGO),
  ...many('constants/colors.js', 'colour', [
    // workspace swatches + washes
    '#C27A4A', '#D4A843', '#C2D64A', '#A8969E', '#8B7355', '#7A5C44', '#6B4D38',
    '#DAC3B3', '#DCD5BA', '#D6DAC1', '#D1C7CB', '#D1C7BB', '#D8CABD', '#CEBDAD',
    // profile colours not listed above
    '#A8BA32', '#E0DBD5', '#E8E2DB', '#8E8E89', '#5C5C57', '#1B1B18',
    // chart segments not listed above
    '#d2d6c5', '#a4b55b', '#8BA32E', '#3c402b', '#3A4030', '#A4B55B', '#C49878', '#9C9A95', '#7A8A50', '#E8E5E0',
  ], PALETTE),
  ...many('pages/LandingPage.jsx', 'colour', ['#FF5F57', '#FEBC2E', '#28C840'], WINDOW),
  ...many('components/landing/HeroAnimation.jsx', 'colour', ['#FF5F57', '#FEBC2E', '#28C840'], WINDOW),
  ...many('pages/LandingPage.jsx', 'colour', [
    '#1A73E8', '#1D1C1D', '#202124', '#5F6368', '#616061', '#E03B3B', '#E8E4DD', '#E8E8E8', '#F2F4F7',
    'rgba(200, 160, 200, ${alpha * 0.4})',
  ], THIRD_PARTY),
  ...many('pages/LandingPage.jsx', 'colour', ['#4285F4', '#34A853', '#FBBC05', '#EA4335'], GOOGLE),
  ...many('pages/LandingPage.jsx', 'colour', [
    '#1B1B18', '#8BA32E', 'rgba(0,0,0,0.02)', 'rgba(0,0,0,0.04)', 'rgba(27, 27, 24, 0.10)', 'rgba(27,27,24,0.04)',
  ], LANDING),
  ...many('components/landing/HeroAnimation.jsx', 'colour', [
    '#D4B8C8', 'rgba(0,0,0,0.035)', 'rgba(0,0,0,0.25)', 'rgba(224,219,213,0.6)', 'rgba(244, 234, 240, 0.65)',
    'rgba(27,27,24,0.04)', 'rgba(27,27,24,0.12)', 'rgba(27,27,24,0.22)', 'rgba(27,27,24,0.35)', 'rgba(27,27,24,0.9)',
  ], HERO),
  { file: 'pages/marketing/FeaturePage.jsx', rule: 'colour', value: 'rgba(0,0,0,0.035)', reason: MARKETING },

  // ---- leading (Task 5) ------------------------------------------------
  // Product UI — real violations, listed in task-5-report.md.
  { file: 'components/PlanPicker.jsx', rule: 'leading', value: 'leading-[1.15]', reason: VIOLATION },
  { file: 'components/UpsellStep.jsx', rule: 'leading', value: 'leading-[1.15]', reason: VIOLATION },
  { file: 'pages/OnboardingPage.jsx', rule: 'leading', value: 'leading-[1.15]', reason: VIOLATION },
  { file: 'components/board/CardDetailPanel.jsx', rule: 'leading', value: 'leading-[21px]', reason: VIOLATION },
  { file: 'components/board/CardVisual.jsx', rule: 'leading', value: 'leading-[1.4]', reason: VIOLATION },
  { file: 'components/board/CardVisual.jsx', rule: 'leading', value: 'leading-[18px]', reason: VIOLATION },
  { file: 'components/board/InlineCardEditor.jsx', rule: 'leading', value: 'leading-[18px]', reason: VIOLATION },
  { file: 'components/board/LabelManagerModal.jsx', rule: 'leading', value: 'leading-[1.4]', reason: VIOLATION },
  { file: 'components/board/cardDetail/CardFiles.jsx', rule: 'leading', value: 'leading-[13px]', reason: VIOLATION },
  { file: 'components/board/filters/LabelFilter.jsx', rule: 'leading', value: 'leading-[1.4]', reason: VIOLATION },
  { file: 'components/layout/SidebarChecklist.jsx', rule: 'leading', value: 'leading-[1.4]', reason: VIOLATION },
  { file: 'components/layout/UserMenu.jsx', rule: 'leading', value: 'leading-[17px]', reason: VIOLATION },
  { file: 'components/ui/FieldError.jsx', rule: 'leading', value: 'leading-[18px]', reason: VIOLATION },
  { file: 'components/ui/Tooltip.jsx', rule: 'leading', value: 'leading-[18px]', reason: VIOLATION },
  { file: 'pages/WorkspacePage.jsx', rule: 'leading', value: 'leading-[18px]', reason: VIOLATION },
  // Parked AI: chat prose and the shared composer (ChatInput + QuickAddBar).
  { file: 'constants/chatStyles.js', rule: 'leading', value: 'leading-[1.7]', reason: AI },
  { file: 'constants/composer.js', rule: 'leading', value: 'leading-[21px]', reason: AI },
  ...many('pages/AssetPreviewSandbox.jsx', 'leading', ['leading-[1.05]', 'leading-[1.1]'], SANDBOX),
  ...many('components/landing/HeroAnimation.jsx', 'leading', ['leading-[1.05]', 'leading-[1.1]', 'leading-[1.4]'], HERO),
  ...many('pages/LandingPage.jsx', 'leading', ['leading-[1.08]', 'leading-[1.4]'], MARKETING),
  { file: 'components/marketing/FaqItem.jsx', rule: 'leading', value: 'leading-[1.6]', reason: MARKETING },
  ...many('components/marketing/MarketingFooter.jsx', 'leading', ['leading-[17px]', 'leading-[19px]'], MARKETING),
  ...many('components/marketing/MarketingNav.jsx', 'leading', ['leading-[15px]', 'leading-[19px]'], MARKETING),
  ...many('components/marketing/articleStyles.js', 'leading', ['leading-[1.3]', 'leading-[1.6]'], MARKETING),
  ...['BlogPage', 'ComparisonsPage', 'ConnectorsPage', 'CustomersPage', 'FeaturesPage', 'SolutionsPage', 'SupportPage', 'TemplatesPage']
    .map((page) => ({ file: `pages/marketing/${page}.jsx`, rule: 'leading', value: 'leading-[1.08]', reason: MARKETING })),
  ...many('pages/marketing/LegalDocPage.jsx', 'leading', ['leading-[1.08]', 'leading-[1.1]', 'leading-[26px]', 'leading-[28px]'], MARKETING),
  ...many('pages/marketing/SupportArticlePage.jsx', 'leading', ['leading-[1.1]', 'leading-[23px]'], MARKETING),

  // ---- spacing (Task 5) ------------------------------------------------
  // Product UI — real violations, listed in task-5-report.md.
  { file: 'components/SearchDialog.jsx', rule: 'spacing', value: 'px-[5px]', reason: VIOLATION },
  { file: 'components/board/IconPicker.jsx', rule: 'spacing', value: 'pl-[34px]', reason: VIOLATION },
  { file: 'components/board/IconPicker.jsx', rule: 'spacing', value: 'px-[9px]', reason: VIOLATION },
  { file: 'components/layout/AppLayout.jsx', rule: 'spacing', value: 'ml-[287px]', reason: VIOLATION },
  { file: 'components/ui/Tooltip.jsx', rule: 'spacing', value: 'py-[3px]', reason: VIOLATION },
  { file: 'components/board/QuickAddBar.jsx', rule: 'spacing', value: 'mt-[1px]', reason: AI },
  { file: 'components/chat/CardRail.jsx', rule: 'spacing', value: 'px-[1.375rem]', reason: AI },
  ...many('components/landing/HeroAnimation.jsx', 'spacing', ['-mb-[2px]', 'ml-[1px]'], HERO),
  ...many('pages/LandingPage.jsx', 'spacing', ['-mb-[2px]', 'ml-[1px]', 'px-[2px]'], MARKETING),
  { file: 'components/marketing/MarketingNav.jsx', rule: 'spacing', value: 'py-[18px]', reason: MARKETING },
  { file: 'components/marketing/articleStyles.js', rule: 'spacing', value: 'mt-[34px]', reason: MARKETING },
  { file: 'pages/marketing/FeaturePage.jsx', rule: 'spacing', value: 'mt-[2px]', reason: MARKETING },

  // ---- inline-style (Task 5) -------------------------------------------
  { file: 'pages/DashboardPage.jsx', rule: 'inline-style', value: 'lineHeight', reason: VIOLATION },

  // ---- native-control (Task 5) -----------------------------------------
  { file: 'components/board/InlineCardEditor.jsx', rule: 'native-control', value: '<textarea', reason: TASK_6 },
  { file: 'components/workspace/WorkspaceCreateModal.jsx', rule: 'native-control', value: '<textarea', reason: TASK_6 },
  { file: 'pages/OnboardingPage.jsx', rule: 'native-control', value: 'type="checkbox"', reason: TASK_6 },
  { file: 'pages/UpgradeProPage.jsx', rule: 'native-control', value: 'type="checkbox"', reason: TASK_6 },
  { file: 'components/chat/ChatInput.jsx', rule: 'native-control', value: '<textarea', reason: AI },
  { file: 'components/board/QuickAddBar.jsx', rule: 'native-control', value: '<textarea', reason: AI },
]
