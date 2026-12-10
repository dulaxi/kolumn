// Shared allow-list for the design-system guards (typeRoles, radiusScale,
// designSystemGuards). Each entry exempts `count` occurrences of one value
// in one file from one rule:
//   { file, rule, value, count, reason }
//   file   — path under src/ (e.g. 'components/ui/Avatar.jsx')
//   rule   — which guard: 'type-size' (raw text size or inline fontSize),
//            'radius', 'colour' (hex / rgb() / hsl() / oklch() … literal or a
//            named Tailwind palette class such as bg-white), 'leading'
//            (leading-[<n>]), 'spacing' (p/m/gap/space-[<n>]),
//            'inline-style' (literal lineHeight / colour keyword in a style
//            object), 'native-control' (<textarea, <select, type="checkbox"
//            outside components/ui/)
//   value  — the exact token allowed in that file (a class such as
//            'text-[10px]', a colour such as '#C2D64A', a property such as
//            'fontSize' / 'lineHeight', or '<textarea' / 'type="checkbox"')
//   count  — exactly how many times it occurs there. More fails as a
//            violation, fewer fails as stale. One value may have several
//            entries with different reasons; their counts add up. Line
//            numbers are deliberately not used (they drift).
//   reason — why it stays; who decided and when
// Never add an entry without a reason specific to it.

// Owner decisions (Task 1 pick sheet)
const AVATAR = 'avatar initials exception, owner 2026-12-09'
const HERO_MOCK = 'animated mock; owner pick 13 covered the greeting only'
// Glyphs and marks sized inline, not text
const TOAST = 'react-hot-toast style object (14px = text-body) and an 18px icon glyph; not a class surface'
const EMOJI = 'emoji icon sized to the icon box, not text'
const WORDMARK = 'logo wordmark sized to the lockup, not text'
const UNDO_GLYPH = 'Phosphor undo-icon glyph in a DOM-built toast button, not text'
const SANDBOX = 'dev-only OG-image sandbox renders the lockup at sample sizes'
// Out of scope by plan
const AI = 'parked AI file'
const TASK_6 = 'swapped in Task 6'
const KLAY = 'Klay sprite palette; Klay art frozen (klayFrozen.test.js)'
const LOGO = 'brand mark artwork: the lime/olive pixel K, same in both themes'
// Data, not styling
const WORKSPACE_SWATCH = 'WORKSPACE_COLORS swatch hex: picker data stored via workspaces.icon'
const PROFILE_SWATCH = 'PROFILE_COLORS: legacy stored value bg-[#…] (profiles.color rows must still match) and its hex, beside the --profile-N token'
// Third-party UI drawn in landing demos
const TRAFFIC_LIGHTS = "macOS window traffic lights in a landing demo window (Apple's UI colours)"
const SLACK = "Slack thread mock on the landing page: Slack's UI colours and the olive @mention"
const TRANSCRIPT = 'meeting-transcript app mock on the landing page: its UI colours and live caret'
const GMAIL = "Gmail mock on the landing page: Gmail's UI colours and the highlight on the extracted text"
const GOOGLE = "Google 'G' logo brand colours (sign-in button)"
// Duplicates the role's own leading
const REDUNDANT_FOOTNOTE = 'redundant with text-footnote (18px leading) — remove in cleanup'
const REDUNDANT_MK_DISPLAY = 'redundant with text-mk-display (1.08 leading) — remove in cleanup'
const REDUNDANT_HEADING = 'redundant with text-heading (28px leading) — remove in cleanup'
// Everything else: listed in task-5-report.md for the owner
const VIOLATION = 'violation — fix pending owner pick'

// many('a.jsx', 'colour', { '#fff': 2, '#000': 1 }, WHY) → one entry per value
const many = (file, rule, counts, reason) =>
  Object.entries(counts).map(([value, count]) => ({ file, rule, value, count, reason }))

export const ALLOW_LIST = [
  // ---- type-size ---------------------------------------------------
  ...many('components/board/CardVisual.jsx', 'type-size', { 'text-[10px]': 2, 'text-[9px]': 2 }, AVATAR),
  { file: 'components/board/DynamicIcon.jsx', rule: 'type-size', value: 'fontSize', count: 1, reason: EMOJI },
  { file: 'components/board/PresenceBar.jsx', rule: 'type-size', value: 'text-[9px]', count: 1, reason: AVATAR },
  ...many('components/board/cardDetail/AssigneePicker.jsx', 'type-size', { 'text-[10px]': 1, 'text-[9px]': 1 }, AVATAR),
  { file: 'components/landing/HeroAnimation.jsx', rule: 'type-size', value: 'fontSize', count: 3, reason: HERO_MOCK },
  { file: 'components/landing/HeroAnimation.jsx', rule: 'type-size', value: 'text-[10px]', count: 1, reason: AVATAR },
  { file: 'components/layout/KolumnLockup.jsx', rule: 'type-size', value: 'fontSize', count: 1, reason: WORDMARK },
  ...many('components/ui/Avatar.jsx', 'type-size', { 'text-[10px]': 1, 'text-[9px]': 1 }, AVATAR),
  { file: 'pages/AssetPreviewSandbox.jsx', rule: 'type-size', value: 'fontSize', count: 3, reason: SANDBOX },
  { file: 'pages/LandingPage.jsx', rule: 'type-size', value: 'text-[10px]', count: 1, reason: AVATAR },
  { file: 'store/boardStore/helpers.js', rule: 'type-size', value: 'font-size', count: 1, reason: UNDO_GLYPH },
  { file: 'utils/toast.js', rule: 'type-size', value: 'fontSize', count: 2, reason: TOAST },

  // ---- colour ------------------------------------------------------
  { file: 'components/board/IconPicker.jsx', rule: 'colour', value: 'bg-black/50', count: 1, reason: VIOLATION },
  { file: 'components/board/QuickAddBar.jsx', rule: 'colour', value: 'bg-black/10', count: 1, reason: AI },
  ...many('components/klay/engine.js', 'colour', { '#1A5DBA': 1, '#1B1B18': 1, '#2E4F7A': 1, '#33303B': 1, '#5B8FD1': 1, '#5C5C57': 1, '#617023': 1, '#8BA32E': 1, '#8F8088': 1, '#A8969E': 1, '#C2566E': 1, '#C27A4A': 1, '#C2D64A': 1, '#C4BFB8': 1, '#D4A843': 1, '#DCEBF9': 1, '#E0DBD5': 1, '#EDEFE2': 1, '#FDFBF7': 1 }, KLAY),
  ...many('components/landing/HeroAnimation.jsx', 'colour', { '#28C840': 1, '#FEBC2E': 1, '#FF5F57': 1 }, TRAFFIC_LIGHTS),
  ...many('components/landing/HeroAnimation.jsx', 'colour', { '#D4B8C8': 1, 'rgba(0,0,0,0.035)': 1, 'rgba(0,0,0,0.25)': 1, 'rgba(224,219,213,0.6)': 1, 'rgba(244, 234, 240, 0.65)': 1, 'rgba(27,27,24,0.04)': 1, 'rgba(27,27,24,0.12)': 1, 'rgba(27,27,24,0.22)': 1, 'rgba(27,27,24,0.35)': 1, 'rgba(27,27,24,0.9)': 1 }, VIOLATION),
  ...many('components/layout/KolumnLogo.jsx', 'colour', { '#8BA32E': 1, '#C2D64A': 2 }, LOGO),
  { file: 'components/ui/Modal.jsx', rule: 'colour', value: 'bg-black/50', count: 1, reason: VIOLATION },
  { file: 'components/ui/Popover.jsx', rule: 'colour', value: 'bg-black/50', count: 1, reason: VIOLATION },
  ...many('constants/colors.js', 'colour', { '#1B1B18': 2, '#5C5C57': 2, '#7A5C44': 2, '#8B7355': 2, '#8E8E89': 2, '#A8969E': 2, '#A8BA32': 2, '#C27A4A': 2, '#C2D64A': 2, '#D4A843': 2, '#E0DBD5': 2, '#E8E2DB': 2 }, PROFILE_SWATCH),
  ...many('constants/colors.js', 'colour', { '#1B1B18': 1, '#3A4030': 1, '#3c402b': 1, '#5C5C57': 1, '#7A5C44': 1, '#7A8A50': 1, '#8BA32E': 2, '#9C9A95': 1, '#A4B55B': 1, '#C49878': 1, '#E8E5E0': 1, '#a4b55b': 1, '#d2d6c5': 1 }, VIOLATION),
  ...many('constants/colors.js', 'colour', { '#6B4D38': 1, '#7A5C44': 1, '#8B7355': 1, '#A8969E': 1, '#C27A4A': 1, '#C2D64A': 1, '#CEBDAD': 1, '#D1C7BB': 1, '#D1C7CB': 1, '#D4A843': 1, '#D6DAC1': 1, '#D8CABD': 1, '#DAC3B3': 1, '#DCD5BA': 1 }, WORKSPACE_SWATCH),
  { file: 'pages/BoardsPage.jsx', rule: 'colour', value: 'bg-black/50', count: 1, reason: VIOLATION },
  ...many('pages/LandingPage.jsx', 'colour', { '#1A73E8': 1, '#202124': 3, '#5F6368': 6, '#8BA32E': 2, '#E8E8E8': 2, 'bg-white': 1, 'rgba(200, 160, 200, ${alpha * 0.4})': 1, 'text-white': 1 }, GMAIL),
  ...many('pages/LandingPage.jsx', 'colour', { '#1B1B18': 2, 'rgba(0,0,0,0.02)': 1, 'rgba(0,0,0,0.04)': 1, 'rgba(27, 27, 24, 0.10)': 1, 'rgba(27,27,24,0.04)': 1 }, VIOLATION),
  ...many('pages/LandingPage.jsx', 'colour', { '#1D1C1D': 3, '#5F6368': 2, '#616061': 2, '#8BA32E': 1, '#E8E4DD': 1, '#E8E8E8': 2, '#F2F4F7': 1, 'bg-white': 2, 'rgba(27,27,24,0.04)': 1 }, SLACK),
  ...many('pages/LandingPage.jsx', 'colour', { '#1D1C1D': 4, '#5F6368': 1, '#616061': 2, '#E03B3B': 3, '#E8E8E8': 2, 'bg-white': 1 }, TRANSCRIPT),
  ...many('pages/LandingPage.jsx', 'colour', { '#28C840': 4, '#FEBC2E': 4, '#FF5F57': 4 }, TRAFFIC_LIGHTS),
  ...many('pages/LandingPage.jsx', 'colour', { '#34A853': 1, '#4285F4': 1, '#EA4335': 1, '#FBBC05': 1 }, GOOGLE),
  { file: 'pages/marketing/FeaturePage.jsx', rule: 'colour', value: 'rgba(0,0,0,0.035)', count: 1, reason: VIOLATION },

  // ---- leading -----------------------------------------------------
  { file: 'components/PlanPicker.jsx', rule: 'leading', value: 'leading-[1.15]', count: 1, reason: VIOLATION },
  { file: 'components/UpsellStep.jsx', rule: 'leading', value: 'leading-[1.15]', count: 1, reason: VIOLATION },
  { file: 'components/board/CardDetailPanel.jsx', rule: 'leading', value: 'leading-[21px]', count: 1, reason: VIOLATION },
  { file: 'components/board/CardVisual.jsx', rule: 'leading', value: 'leading-[1.4]', count: 1, reason: VIOLATION },
  { file: 'components/board/CardVisual.jsx', rule: 'leading', value: 'leading-[18px]', count: 1, reason: REDUNDANT_FOOTNOTE },
  { file: 'components/board/InlineCardEditor.jsx', rule: 'leading', value: 'leading-[18px]', count: 1, reason: REDUNDANT_FOOTNOTE },
  { file: 'components/board/LabelManagerModal.jsx', rule: 'leading', value: 'leading-[1.4]', count: 1, reason: VIOLATION },
  { file: 'components/board/cardDetail/CardFiles.jsx', rule: 'leading', value: 'leading-[13px]', count: 1, reason: VIOLATION },
  { file: 'components/board/filters/LabelFilter.jsx', rule: 'leading', value: 'leading-[1.4]', count: 1, reason: VIOLATION },
  ...many('components/landing/HeroAnimation.jsx', 'leading', { 'leading-[1.05]': 1, 'leading-[1.1]': 1, 'leading-[1.4]': 3 }, VIOLATION),
  { file: 'components/layout/SidebarChecklist.jsx', rule: 'leading', value: 'leading-[1.4]', count: 1, reason: VIOLATION },
  { file: 'components/layout/UserMenu.jsx', rule: 'leading', value: 'leading-[17px]', count: 1, reason: VIOLATION },
  { file: 'components/marketing/FaqItem.jsx', rule: 'leading', value: 'leading-[1.6]', count: 1, reason: VIOLATION },
  ...many('components/marketing/MarketingFooter.jsx', 'leading', { 'leading-[17px]': 1, 'leading-[19px]': 1 }, VIOLATION),
  ...many('components/marketing/MarketingNav.jsx', 'leading', { 'leading-[15px]': 2, 'leading-[19px]': 1 }, VIOLATION),
  ...many('components/marketing/articleStyles.js', 'leading', { 'leading-[1.3]': 2, 'leading-[1.6]': 3 }, VIOLATION),
  { file: 'components/ui/FieldError.jsx', rule: 'leading', value: 'leading-[18px]', count: 1, reason: REDUNDANT_FOOTNOTE },
  { file: 'components/ui/Tooltip.jsx', rule: 'leading', value: 'leading-[18px]', count: 1, reason: REDUNDANT_FOOTNOTE },
  { file: 'constants/chatStyles.js', rule: 'leading', value: 'leading-[1.7]', count: 1, reason: AI },
  { file: 'constants/composer.js', rule: 'leading', value: 'leading-[21px]', count: 1, reason: AI },
  ...many('pages/AssetPreviewSandbox.jsx', 'leading', { 'leading-[1.05]': 2, 'leading-[1.1]': 1 }, SANDBOX),
  { file: 'pages/LandingPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  { file: 'pages/LandingPage.jsx', rule: 'leading', value: 'leading-[1.4]', count: 3, reason: VIOLATION },
  { file: 'pages/OnboardingPage.jsx', rule: 'leading', value: 'leading-[1.15]', count: 5, reason: VIOLATION },
  { file: 'pages/WorkspacePage.jsx', rule: 'leading', value: 'leading-[18px]', count: 1, reason: REDUNDANT_FOOTNOTE },
  { file: 'pages/marketing/BlogPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  { file: 'pages/marketing/ComparisonsPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  { file: 'pages/marketing/ConnectorsPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  { file: 'pages/marketing/CustomersPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  { file: 'pages/marketing/FeaturesPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  ...many('pages/marketing/LegalDocPage.jsx', 'leading', { 'leading-[1.08]': 1, 'leading-[1.1]': 1, 'leading-[26px]': 2 }, VIOLATION),
  { file: 'pages/marketing/LegalDocPage.jsx', rule: 'leading', value: 'leading-[28px]', count: 1, reason: REDUNDANT_HEADING },
  { file: 'pages/marketing/SolutionsPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  ...many('pages/marketing/SupportArticlePage.jsx', 'leading', { 'leading-[1.1]': 1, 'leading-[23px]': 3 }, VIOLATION),
  { file: 'pages/marketing/SupportPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },
  { file: 'pages/marketing/TemplatesPage.jsx', rule: 'leading', value: 'leading-[1.08]', count: 1, reason: REDUNDANT_MK_DISPLAY },

  // ---- spacing -----------------------------------------------------
  { file: 'components/SearchDialog.jsx', rule: 'spacing', value: 'px-[5px]', count: 1, reason: VIOLATION },
  ...many('components/board/IconPicker.jsx', 'spacing', { 'pl-[34px]': 1, 'px-[9px]': 1 }, VIOLATION),
  { file: 'components/board/QuickAddBar.jsx', rule: 'spacing', value: 'mt-[1px]', count: 1, reason: AI },
  { file: 'components/chat/CardRail.jsx', rule: 'spacing', value: 'px-[1.375rem]', count: 2, reason: AI },
  ...many('components/landing/HeroAnimation.jsx', 'spacing', { '-mb-[2px]': 1, 'ml-[1px]': 1 }, VIOLATION),
  { file: 'components/layout/AppLayout.jsx', rule: 'spacing', value: 'ml-[287px]', count: 1, reason: VIOLATION },
  { file: 'components/marketing/MarketingNav.jsx', rule: 'spacing', value: 'py-[18px]', count: 1, reason: VIOLATION },
  { file: 'components/marketing/articleStyles.js', rule: 'spacing', value: 'mt-[34px]', count: 1, reason: VIOLATION },
  { file: 'components/ui/Tooltip.jsx', rule: 'spacing', value: 'py-[3px]', count: 1, reason: VIOLATION },
  ...many('pages/LandingPage.jsx', 'spacing', { '-mb-[2px]': 1, 'ml-[1px]': 1 }, TRANSCRIPT),
  { file: 'pages/LandingPage.jsx', rule: 'spacing', value: 'px-[2px]', count: 1, reason: GMAIL },
  { file: 'pages/marketing/FeaturePage.jsx', rule: 'spacing', value: 'mt-[2px]', count: 1, reason: VIOLATION },

  // ---- inline-style ------------------------------------------------
  { file: 'pages/DashboardPage.jsx', rule: 'inline-style', value: 'lineHeight', count: 1, reason: VIOLATION },

  // ---- native-control ----------------------------------------------
  { file: 'components/board/InlineCardEditor.jsx', rule: 'native-control', value: '<textarea', count: 1, reason: TASK_6 },
  { file: 'components/board/QuickAddBar.jsx', rule: 'native-control', value: '<textarea', count: 1, reason: AI },
  { file: 'components/chat/ChatInput.jsx', rule: 'native-control', value: '<textarea', count: 1, reason: AI },
  { file: 'components/workspace/WorkspaceCreateModal.jsx', rule: 'native-control', value: '<textarea', count: 1, reason: TASK_6 },
  { file: 'pages/OnboardingPage.jsx', rule: 'native-control', value: 'type="checkbox"', count: 1, reason: TASK_6 },
  { file: 'pages/UpgradeProPage.jsx', rule: 'native-control', value: 'type="checkbox"', count: 1, reason: TASK_6 },
]
