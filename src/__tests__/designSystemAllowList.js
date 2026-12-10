// Shared allow-list for the design-system guards (type roles, radius, …).
// Each entry exempts one value in one file from one rule:
//   { file, rule, value, reason }
//   file   — path under src/ (e.g. 'components/ui/Avatar.jsx')
//   rule   — which guard: 'type-size' (raw text size or inline fontSize)
//   value  — the exact token allowed in that file (a class such as
//            'text-[10px]', or 'fontSize' for any inline font size there)
//   reason — why it stays; who decided and when
// Later tasks extend this list; never add an entry without a reason.

const AVATAR = 'avatar initials exception, owner 2026-12-09'
const HERO_MOCK = 'animated mock; owner pick 13 covered the greeting only'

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
]
