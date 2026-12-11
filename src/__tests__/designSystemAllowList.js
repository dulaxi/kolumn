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
//            outside components/ui/), 'height' (h / min-h / size-[<n>px|rem|em]),
//            'motion' (duration-N, delay-N, ease-in|out|linear, ease-[…],
//            animate-[…Nms…], or a transition / animation style string with
//            a literal time), 'leading-override' (a named leading-* in the
//            same class list as a type role), 'motion-js' (a literal
//            duration / delay in a framer-motion transition), 'css' (a
//            literal size / radius / spacing / weight / time or a raw
//            colour in src/**/*.css outside the token blocks; the value is
//            'property: literal', a colour, or an @apply class). Font
//            weights and fractional steps have no entries: their guards
//            check against a fixed set.
//   value  — the exact token allowed in that file (a class such as
//            'text-[10px]', a colour such as '#C2D64A', a property such as
//            'fontSize' / 'lineHeight' / 'fontWeight' / 'transition', a
//            framer-motion key 'duration' / 'delay', a CSS declaration
//            such as 'border-radius: 10px', or '<textarea' /
//            'type="checkbox"')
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
// Owner decisions (Task 7 pick sheet 2, 2026-12-10)
const DEFERRED_MARKETING = 'deferred to marketing pass, owner 2026-12-10'
const CLAUDE_MEASURED = 'claude.ai measured 3/8, owner 2026-12-10'
const TEXTAREA_LEADING = 'not redundant: the Textarea primitive sets its own leading, so text-footnote alone would be 1px off (Task 6); kept by owner pick 47'
// Heights outside h-control* (final-review fix I1, 2026-12-10)
const BAR_45 = 'the 45px bar: sidebar logo row, desktop page header, sidebar footer (DESIGN.md §5, 2026-12-07; was 64). One height in five files; a token is Known debt'
const PRIMITIVE_18 = 'primitive geometry measured on claude.ai: Badge 18px pill (DESIGN.md §2) / Switch 32×18 track (§5)'
const KBD_22 = 'Kbd primitive: the 22px key chip (DESIGN.md §5, 2026-12-10)'
const COUNT_PILL = "hand-rolled count pill at Badge's 18px; should become <Badge> (Known debt)"
const ICON_BOX = 'w/h pair sizing a glyph or radio, not a control: card tick 18, card icon 22, payment radio 18, 3px dot'
const FILE_TAG = 'file-type tag on a file tile, 18px (DESIGN.md §5 card files)'
const LAYOUT_FLOOR = 'layout box, not a control: a fixed frame or a min-height floor for its content'
const ICON_GRID = "IconPicker's fixed 288px grid viewport (DESIGN.md §5, claude.ai measured 2026-12-08)"
const SEARCH_FOOTER = '⌘K dialog footer bar, 42px (DESIGN.md §5 search dialog)'
const BOARD_TILE = "dashboard board tile's 88px preview band (DESIGN.md §5)"
const MK_FLOOR = 'marketing card / hero min-height, a layout floor; marketing pass'
const LANDING_MOCK = 'landing mock art: the mock composer line and live carets'
// Motion literals outside ui/ (final-review fix I3, 2026-12-10). ui/ is on
// the --dur-* tokens; these move when their surface is next worked on.
const ROW_HOVER_75 = 'sidebar / picker row hover at 75ms, outside ui/; to --dur-hover in a sidebar pass (final review I3)'
const SIDEBAR_COLLAPSE = 'desktop sidebar collapse: width / margin over 200ms; no token yet'
const BOARD_NAME = "BoardSelector's name reveal: max-width 320ms + opacity 180ms in a style string; no token yet"
const CHECKLIST_BAR = 'Get-started progress bar fill, 300ms ease-out; no token yet'
const UPSELL_FADE = 'onboarding upsell illustration cross-fade, 500ms; no token yet'
const MK_MOTION = 'marketing hover / disclosure motion; marketing pass'
const LANDING_MOTION = 'landing page art and demo motion; marketing pass'
// Guard holes closed (design-debt Task 2, 2026-12-10): what each new rule
// found on day one.
const LEADING_OVERRIDE = 'role line-height overridden — review when surface is touched'
const GREETING_STYLE = 'dashboard greeting: em gap tracks the mark at every width, Clash weight beside its font family; to classes when the greeting is next touched'
const LANDING_TYPE = 'landing mock display type: Clash / Sentient weight set beside an inline family; marketing pass'
const SELECTION = '::selection colours (light ink on lime wash, dark lime 30%); no --selection-* token yet'
const SUBTLE_SCROLLBAR = '.subtle-scrollbar: hover-only thin thumb (10px track, 0.2s fade, warm grey); predates the --scrollbar-* tokens'
const SCROLLBAR_THUMB = 'global scrollbar thumb: fully round (owner pick 18) and its 0.2s colour fade; no token yet'
const GHOST_SETTLE = 'ghost-card settle and slot growth, 0.26s (ghost-anim picker); no --dur-* token yet'
const NAV_STAGGER = 'marketing phone-menu row stagger (30ms step + 60ms offset); marketing pass'
const SLIDE_IN = '.animate-slide-in-right, 0.2s; no --dur-* token yet'
const LETTER_WAVE = 'LetterWave: --wave-dur fallback and the 90ms per-letter step (<LetterWave> sets --wave-dur per label)'
const TOAST_PULSE = 'offline-toast pulse dot: a 6px circle breathing over 1.6s'
const AI_CSS = 'AI surface styling in index.css (shimmer band, typing wave, AI card skeleton); parked with the AI rework'
const TOUCH_PHONE = 'phone + finger rows and sheet items: 15px / 22px text, 10px corners, 8px gap, measured on claude.ai 2026-12-07; unlayered CSS so it beats the utilities'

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
  { file: 'components/board/QuickAddBar.jsx', rule: 'colour', value: 'bg-black/10', count: 1, reason: AI },
  ...many('components/klay/engine.js', 'colour', { '#1A5DBA': 1, '#1B1B18': 1, '#2E4F7A': 1, '#33303B': 1, '#5B8FD1': 1, '#5C5C57': 1, '#617023': 1, '#8BA32E': 1, '#8F8088': 1, '#A8969E': 1, '#C2566E': 1, '#C27A4A': 1, '#C2D64A': 1, '#C4BFB8': 1, '#D4A843': 1, '#DCEBF9': 1, '#E0DBD5': 1, '#EDEFE2': 1, '#FDFBF7': 1 }, KLAY),
  ...many('components/landing/HeroAnimation.jsx', 'colour', { '#28C840': 1, '#FEBC2E': 1, '#FF5F57': 1 }, TRAFFIC_LIGHTS),
  ...many('components/landing/HeroAnimation.jsx', 'colour', { '#D4B8C8': 1, 'rgba(0,0,0,0.035)': 1, 'rgba(0,0,0,0.25)': 1, 'rgba(224,219,213,0.6)': 1, 'rgba(244, 234, 240, 0.65)': 1, 'rgba(27,27,24,0.04)': 1, 'rgba(27,27,24,0.12)': 1, 'rgba(27,27,24,0.22)': 1, 'rgba(27,27,24,0.35)': 1, 'rgba(27,27,24,0.9)': 1 }, DEFERRED_MARKETING),
  ...many('components/layout/KolumnLogo.jsx', 'colour', { '#8BA32E': 1, '#C2D64A': 2 }, LOGO),
  ...many('constants/colors.js', 'colour', { '#1B1B18': 2, '#5C5C57': 2, '#7A5C44': 2, '#8B7355': 2, '#8E8E89': 2, '#A8969E': 2, '#A8BA32': 2, '#C27A4A': 2, '#C2D64A': 2, '#D4A843': 2, '#E0DBD5': 2, '#E8E2DB': 2 }, PROFILE_SWATCH),
  ...many('constants/colors.js', 'colour', { '#6B4D38': 1, '#7A5C44': 1, '#8B7355': 1, '#A8969E': 1, '#C27A4A': 1, '#C2D64A': 1, '#CEBDAD': 1, '#D1C7BB': 1, '#D1C7CB': 1, '#D4A843': 1, '#D6DAC1': 1, '#D8CABD': 1, '#DAC3B3': 1, '#DCD5BA': 1 }, WORKSPACE_SWATCH),
  ...many('pages/LandingPage.jsx', 'colour', { '#1A73E8': 1, '#202124': 3, '#5F6368': 6, '#8BA32E': 2, '#E8E8E8': 2, 'bg-white': 1, 'rgba(200, 160, 200, ${alpha * 0.4})': 1, 'text-white': 1 }, GMAIL),
  ...many('pages/LandingPage.jsx', 'colour', { '#1B1B18': 2, 'rgba(0,0,0,0.02)': 1, 'rgba(0,0,0,0.04)': 1, 'rgba(27, 27, 24, 0.10)': 1, 'rgba(27,27,24,0.04)': 1 }, DEFERRED_MARKETING),
  ...many('pages/LandingPage.jsx', 'colour', { '#1D1C1D': 3, '#5F6368': 2, '#616061': 2, '#8BA32E': 1, '#E8E4DD': 1, '#E8E8E8': 2, '#F2F4F7': 1, 'bg-white': 2, 'rgba(27,27,24,0.04)': 1 }, SLACK),
  ...many('pages/LandingPage.jsx', 'colour', { '#1D1C1D': 4, '#5F6368': 1, '#616061': 2, '#E03B3B': 3, '#E8E8E8': 2, 'bg-white': 1 }, TRANSCRIPT),
  ...many('pages/LandingPage.jsx', 'colour', { '#28C840': 4, '#FEBC2E': 4, '#FF5F57': 4 }, TRAFFIC_LIGHTS),
  ...many('pages/LandingPage.jsx', 'colour', { '#34A853': 1, '#4285F4': 1, '#EA4335': 1, '#FBBC05': 1 }, GOOGLE),
  { file: 'pages/marketing/FeaturePage.jsx', rule: 'colour', value: 'rgba(0,0,0,0.035)', count: 1, reason: DEFERRED_MARKETING },

  // ---- leading -----------------------------------------------------
  { file: 'components/board/InlineCardEditor.jsx', rule: 'leading', value: 'leading-[18px]', count: 1, reason: TEXTAREA_LEADING },
  { file: 'constants/chatStyles.js', rule: 'leading', value: 'leading-[1.7]', count: 1, reason: AI },
  { file: 'constants/composer.js', rule: 'leading', value: 'leading-[21px]', count: 1, reason: AI },
  ...many('pages/AssetPreviewSandbox.jsx', 'leading', { 'leading-[1.05]': 2, 'leading-[1.1]': 1 }, SANDBOX),

  // ---- spacing -----------------------------------------------------
  { file: 'components/board/QuickAddBar.jsx', rule: 'spacing', value: 'mt-[1px]', count: 1, reason: AI },
  { file: 'components/chat/CardRail.jsx', rule: 'spacing', value: 'px-[1.375rem]', count: 2, reason: AI },
  { file: 'components/ui/Tooltip.jsx', rule: 'spacing', value: 'py-[3px]', count: 1, reason: CLAUDE_MEASURED },
  ...many('pages/LandingPage.jsx', 'spacing', { '-mb-[2px]': 1, 'ml-[1px]': 1 }, TRANSCRIPT),
  { file: 'pages/LandingPage.jsx', rule: 'spacing', value: 'px-[2px]', count: 1, reason: GMAIL },

  // ---- inline-style ------------------------------------------------
  { file: 'components/chat/MarkdownRenderer.jsx', rule: 'inline-style', value: 'fontWeight', count: 2, reason: AI },
  { file: 'components/landing/HeroAnimation.jsx', rule: 'inline-style', value: 'fontWeight', count: 3, reason: LANDING_TYPE },
  ...many('pages/DashboardPage.jsx', 'inline-style', { gap: 1, fontWeight: 1 }, GREETING_STYLE),
  { file: 'pages/LandingPage.jsx', rule: 'inline-style', value: 'fontWeight', count: 2, reason: LANDING_TYPE },

  // ---- height ------------------------------------------------------
  { file: 'components/ErrorBoundary.jsx', rule: 'height', value: 'min-h-[300px]', count: 1, reason: LAYOUT_FLOOR },
  { file: 'components/SearchDialog.jsx', rule: 'height', value: 'h-[42px]', count: 1, reason: SEARCH_FOOTER },
  { file: 'components/UpsellStep.jsx', rule: 'height', value: 'h-[170px]', count: 1, reason: LAYOUT_FLOOR },
  { file: 'components/board/CardDetailPanel.jsx', rule: 'height', value: 'h-[22px]', count: 1, reason: ICON_BOX },
  { file: 'components/board/CardVisual.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: ICON_BOX },
  { file: 'components/board/Column.jsx', rule: 'height', value: 'min-h-[80px]', count: 1, reason: LAYOUT_FLOOR },
  { file: 'components/board/IconPicker.jsx', rule: 'height', value: 'h-[288px]', count: 1, reason: ICON_GRID },
  { file: 'components/board/InlineCardEditor.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: ICON_BOX },
  { file: 'components/board/cardDetail/CardFiles.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: FILE_TAG },
  ...many('components/landing/HeroAnimation.jsx', 'height', { 'h-[1.05em]': 1, 'min-h-[1.5rem]': 1 }, LANDING_MOCK),
  { file: 'components/layout/FreePlanPill.jsx', rule: 'height', value: 'h-[3px]', count: 1, reason: ICON_BOX },
  { file: 'components/layout/Header.jsx', rule: 'height', value: 'min-h-[45px]', count: 1, reason: BAR_45 },
  { file: 'components/layout/RouteLoadingShell.jsx', rule: 'height', value: 'h-[45px]', count: 1, reason: BAR_45 },
  { file: 'components/layout/Sidebar.jsx', rule: 'height', value: 'h-[45px]', count: 1, reason: BAR_45 },
  { file: 'components/layout/SidebarBottom.jsx', rule: 'height', value: 'h-[45px]', count: 1, reason: BAR_45 },
  { file: 'components/layout/SidebarFallback.jsx', rule: 'height', value: 'h-[45px]', count: 1, reason: BAR_45 },
  { file: 'components/layout/SidebarNav.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: COUNT_PILL },
  { file: 'components/layout/WorkspaceDropdown.jsx', rule: 'height', value: 'h-[18px]', count: 2, reason: COUNT_PILL },
  { file: 'components/ui/Badge.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: PRIMITIVE_18 },
  { file: 'components/ui/Kbd.jsx', rule: 'height', value: 'h-[22px]', count: 1, reason: KBD_22 },
  { file: 'components/ui/Switch.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: PRIMITIVE_18 },
  { file: 'constants/composer.js', rule: 'height', value: 'min-h-[1.5rem]', count: 1, reason: AI },
  { file: 'pages/AssetPreviewSandbox.jsx', rule: 'height', value: 'h-[3px]', count: 3, reason: SANDBOX },
  { file: 'pages/ChatListPage.jsx', rule: 'height', value: 'h-[53px]', count: 1, reason: AI },
  { file: 'pages/DashboardPage.jsx', rule: 'height', value: 'h-[88px]', count: 1, reason: BOARD_TILE },
  { file: 'pages/LandingPage.jsx', rule: 'height', value: 'h-[1em]', count: 1, reason: LANDING_MOCK },
  { file: 'pages/UpgradeProPage.jsx', rule: 'height', value: 'h-[18px]', count: 1, reason: ICON_BOX },
  { file: 'pages/marketing/CareersPage.jsx', rule: 'height', value: 'min-h-[72px]', count: 1, reason: MK_FLOOR },
  { file: 'pages/marketing/ComparisonsPage.jsx', rule: 'height', value: 'min-h-[200px]', count: 1, reason: MK_FLOOR },
  { file: 'pages/marketing/SolutionPage.jsx', rule: 'height', value: 'min-h-[240px]', count: 1, reason: MK_FLOOR },
  { file: 'pages/marketing/SolutionsPage.jsx', rule: 'height', value: 'min-h-[220px]', count: 1, reason: MK_FLOOR },
  { file: 'pages/marketing/TutorialPage.jsx', rule: 'height', value: 'min-h-[240px]', count: 1, reason: MK_FLOOR },

  // ---- motion ------------------------------------------------------
  { file: 'components/UpsellStep.jsx', rule: 'motion', value: 'duration-500', count: 3, reason: UPSELL_FADE },
  { file: 'components/blog/PostCard.jsx', rule: 'motion', value: 'duration-150', count: 1, reason: MK_MOTION },
  ...many('components/board/BoardSelector.jsx', 'motion', { transition: 1, 'ease-out': 1 }, BOARD_NAME),
  { file: 'components/board/IconPicker.jsx', rule: 'motion', value: 'duration-75', count: 1, reason: ROW_HOVER_75 },
  ...many('components/board/QuickAddBar.jsx', 'motion', {
    'duration-300': 1, 'duration-200': 1,
    'animate-[pill-bounce-out_175ms_ease-in_forwards]': 1,
    'animate-[pill-bounce-in_275ms_cubic-bezier(0.34,1.56,0.64,1)_forwards]': 1,
  }, AI),
  { file: 'components/customers/StoryCard.jsx', rule: 'motion', value: 'duration-150', count: 1, reason: MK_MOTION },
  { file: 'components/layout/AppLayout.jsx', rule: 'motion', value: 'duration-200', count: 1, reason: SIDEBAR_COLLAPSE },
  { file: 'components/layout/Sidebar.jsx', rule: 'motion', value: 'duration-200', count: 1, reason: SIDEBAR_COLLAPSE },
  { file: 'components/layout/Sidebar.jsx', rule: 'motion', value: 'duration-75', count: 1, reason: ROW_HOVER_75 },
  { file: 'components/layout/SidebarBoardItem.jsx', rule: 'motion', value: 'duration-75', count: 1, reason: ROW_HOVER_75 },
  ...many('components/layout/SidebarChecklist.jsx', 'motion', { 'duration-300': 1, 'ease-out': 1 }, CHECKLIST_BAR),
  { file: 'components/layout/SidebarNav.jsx', rule: 'motion', value: 'duration-75', count: 1, reason: ROW_HOVER_75 },
  { file: 'components/layout/WorkspaceDropdown.jsx', rule: 'motion', value: 'duration-75', count: 1, reason: ROW_HOVER_75 },
  { file: 'components/layout/WorkspaceSidebar.jsx', rule: 'motion', value: 'duration-75', count: 1, reason: ROW_HOVER_75 },
  ...many('components/marketing/FaqItem.jsx', 'motion', { 'duration-300': 1, 'ease-out': 1 }, MK_MOTION),
  { file: 'components/tutorials/TutorialCard.jsx', rule: 'motion', value: 'duration-150', count: 1, reason: MK_MOTION },
  ...many('pages/LandingPage.jsx', 'motion', {
    animation: 7, transition: 1, 'duration-200': 4, 'duration-300': 1, 'duration-500': 2,
    'ease-[cubic-bezier(0.4,0,0.2,1)]': 1,
  }, LANDING_MOTION),
  { file: 'pages/marketing/CustomersPage.jsx', rule: 'motion', value: 'duration-150', count: 1, reason: MK_MOTION },

  // ---- motion-js ---------------------------------------------------
  ...many('components/landing/HeroAnimation.jsx', 'motion-js', { duration: 23, delay: 3 }, LANDING_MOTION),

  // ---- leading-override --------------------------------------------
  ...many('components/ErrorBoundary.jsx', 'leading-override', { 'leading-5': 1, 'leading-7': 1 }, LEADING_OVERRIDE),
  { file: 'components/PlanCard.jsx', rule: 'leading-override', value: 'leading-12', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/ShortcutsSheet.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  ...many('components/UpsellStep.jsx', 'leading-override', { 'leading-4': 1, 'leading-normal': 1 }, LEADING_OVERRIDE),
  { file: 'components/blog/PostCard.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/ArchivedCardsPanel.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  ...many('components/board/BoardActivityModal.jsx', 'leading-override', { 'leading-6': 1, 'leading-relaxed': 1 }, LEADING_OVERRIDE),
  { file: 'components/board/BoardDetailsModal.jsx', rule: 'leading-override', value: 'leading-7', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/BoardShareModal.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/CardDetailPanel.jsx', rule: 'leading-override', value: 'leading-8', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/Column.jsx', rule: 'leading-override', value: 'leading-4', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/CreateBoardModal.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/LabelManagerModal.jsx', rule: 'leading-override', value: 'leading-7', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/board/QuickAddBar.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/changelog/ChangelogEntryRow.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/customers/StoryCard.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  ...many('components/landing/HeroAnimation.jsx', 'leading-override', { 'leading-relaxed': 1, 'leading-snug': 1 }, LEADING_OVERRIDE),
  { file: 'components/layout/AppLayout.jsx', rule: 'leading-override', value: 'leading-8', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/layout/NotificationBell.jsx', rule: 'leading-override', value: 'leading-5', count: 3, reason: LEADING_OVERRIDE },
  { file: 'components/layout/Sidebar.jsx', rule: 'leading-override', value: 'leading-5', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/layout/SidebarNav.jsx', rule: 'leading-override', value: 'leading-4', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/marketing/FaqItem.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/marketing/MarketingNav.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/marketing/Prose.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/marketing/UseCaseShowcase.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/settings/BillingSection.jsx', rule: 'leading-override', value: 'leading-5', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/settings/SettingsModal.jsx', rule: 'leading-override', value: 'leading-5', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/settings/SettingsSection.jsx', rule: 'leading-override', value: 'leading-5', count: 1, reason: LEADING_OVERRIDE },
  ...many('components/templates/TemplateTile.jsx', 'leading-override', { 'leading-relaxed': 1, 'leading-tight': 1 }, LEADING_OVERRIDE),
  { file: 'components/tutorials/TutorialCard.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/ui/CodeBlock.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/ui/EmptyState.jsx', rule: 'leading-override', value: 'leading-7', count: 1, reason: LEADING_OVERRIDE },
  { file: 'components/ui/InlineNotice.jsx', rule: 'leading-override', value: 'leading-5', count: 1, reason: LEADING_OVERRIDE },
  ...many('components/ui/NotFoundState.jsx', 'leading-override', { 'leading-5': 1, 'leading-7': 1 }, LEADING_OVERRIDE),
  { file: 'components/workspace/WorkspaceHeader.jsx', rule: 'leading-override', value: 'leading-8', count: 2, reason: LEADING_OVERRIDE },
  { file: 'constants/chatStyles.js', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  { file: 'constants/dialogStyles.js', rule: 'leading-override', value: 'leading-7', count: 1, reason: LEADING_OVERRIDE },
  { file: 'pages/AssetPreviewSandbox.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  { file: 'pages/BoardsPage.jsx', rule: 'leading-override', value: 'leading-8', count: 1, reason: LEADING_OVERRIDE },
  { file: 'pages/BuilderPage.jsx', rule: 'leading-override', value: 'leading-8', count: 1, reason: LEADING_OVERRIDE },
  { file: 'pages/ChatListPage.jsx', rule: 'leading-override', value: 'leading-8', count: 1, reason: LEADING_OVERRIDE },
  ...many('pages/LandingPage.jsx', 'leading-override', { 'leading-relaxed': 6, 'leading-tight': 3 }, LEADING_OVERRIDE),
  { file: 'pages/OnboardingPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 3, reason: LEADING_OVERRIDE },
  ...many('pages/UpgradeProPage.jsx', 'leading-override', { 'leading-6': 1, 'leading-8': 1, 'leading-relaxed': 1 }, LEADING_OVERRIDE),
  { file: 'pages/marketing/AboutPage.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  ...many('pages/marketing/ComparisonPage.jsx', 'leading-override', { 'leading-6': 1, 'leading-7': 3, 'leading-8': 1, 'leading-snug': 1 }, LEADING_OVERRIDE),
  ...many('pages/marketing/ComparisonsPage.jsx', 'leading-override', { 'leading-6': 1, 'leading-8': 1 }, LEADING_OVERRIDE),
  { file: 'pages/marketing/ConnectorsPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 2, reason: LEADING_OVERRIDE },
  { file: 'pages/marketing/CustomerStoryPage.jsx', rule: 'leading-override', value: 'leading-snug', count: 1, reason: LEADING_OVERRIDE },
  ...many('pages/marketing/CustomersPage.jsx', 'leading-override', { 'leading-8': 1, 'leading-snug': 1 }, LEADING_OVERRIDE),
  ...many('pages/marketing/FeaturePage.jsx', 'leading-override', { 'leading-6': 3, 'leading-8': 1, 'leading-relaxed': 1 }, LEADING_OVERRIDE),
  ...many('pages/marketing/FeaturesPage.jsx', 'leading-override', { 'leading-6': 2, 'leading-relaxed': 1 }, LEADING_OVERRIDE),
  { file: 'pages/marketing/PricingPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  { file: 'pages/marketing/SecurityPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  ...many('pages/marketing/SolutionPage.jsx', 'leading-override', { 'leading-8': 1, 'leading-snug': 1 }, LEADING_OVERRIDE),
  ...many('pages/marketing/SolutionsPage.jsx', 'leading-override', { 'leading-6': 2, 'leading-8': 1 }, LEADING_OVERRIDE),
  { file: 'pages/marketing/StatusPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },
  ...many('pages/marketing/SupportPage.jsx', 'leading-override', { 'leading-5': 1, 'leading-relaxed': 1 }, LEADING_OVERRIDE),
  { file: 'pages/marketing/TemplatePage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 2, reason: LEADING_OVERRIDE },
  { file: 'pages/marketing/TemplatesPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 2, reason: LEADING_OVERRIDE },
  { file: 'pages/marketing/TutorialPage.jsx', rule: 'leading-override', value: 'leading-6', count: 1, reason: LEADING_OVERRIDE },
  { file: 'pages/marketing/TutorialsPage.jsx', rule: 'leading-override', value: 'leading-relaxed', count: 1, reason: LEADING_OVERRIDE },

  // ---- css (src/**/*.css outside the token blocks) -----------------
  ...many('index.css', 'css', { 'rgba(194, 214, 74, 0.3)': 1, '#E8E5E0': 1, '#EEF2D6': 1, '#1B1B18': 1 }, SELECTION),
  ...many('index.css', 'css', {
    'transition: 0.2s': 2, 'rgba(140, 140, 130, 0.25)': 2, 'rgba(140, 140, 130, 0.4)': 1, 'border-radius: 10px': 1,
  }, SUBTLE_SCROLLBAR),
  ...many('index.css', 'css', { 'border-radius: 9999px': 1, 'transition: 0.2s': 1 }, SCROLLBAR_THUMB),
  { file: 'index.css', rule: 'css', value: 'animation: 0.26s', count: 2, reason: GHOST_SETTLE },
  ...many('index.css', 'css', { 'animation-delay: 30ms': 1, 'animation-delay: 60ms': 1 }, NAV_STAGGER),
  { file: 'index.css', rule: 'css', value: 'animation: 0.2s', count: 1, reason: SLIDE_IN },
  ...many('index.css', 'css', { '#C2D64A': 1, '#D4A843': 1, '#C27A4A': 1, '#A8969E': 1 }, AI_CSS),
  ...many('index.css', 'css', { 'animation: 1.6s': 1, 'animation-delay: 90ms': 1 }, LETTER_WAVE),
  ...many('index.css', 'css', { 'animation: 1.8s': 1, 'animation-delay: 90ms': 1 }, AI_CSS),
  ...many('index.css', 'css', { 'animation: 1.6s': 1, 'border-radius: 50%': 1 }, TOAST_PULSE),
  ...many('index.css', 'css', { 'border-radius: 6px': 1, 'animation: 2s': 1 }, AI_CSS),
  ...many('index.css', 'css', {
    'font-size: 15px': 2, 'line-height: 22px': 1, 'border-radius: 10px': 2, 'margin-bottom: 8px': 1,
  }, TOUCH_PHONE),

  // ---- native-control ----------------------------------------------
  { file: 'components/board/QuickAddBar.jsx', rule: 'native-control', value: '<textarea', count: 1, reason: AI },
  { file: 'components/chat/ChatInput.jsx', rule: 'native-control', value: '<textarea', count: 1, reason: AI },
]
