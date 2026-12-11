import { ArrowsDownUp, MagnifyingGlass } from '@phosphor-icons/react'
import Tooltip from '../components/ui/Tooltip'
import EmptyState from '../components/ui/EmptyState'
import { PageHeader } from '../components/layout/headerSlot'
import { TOOLBAR_BTN, TOOLBAR_BTN_FILL_PRIMARY, TOOLBAR_ICON_BTN, TOOLBAR_ICON_FILL } from '../constants/buttonStyles'

export default function BuilderPage() {
  return (
    <div className="w-full py-6">
      {/* Header — desktop: portaled into the 45px bar; mobile: inline here */}
      <PageHeader align="narrow">
        <h1 className="font-heading font-[425] text-page-title leading-8 tracking-tight text-[var(--text-primary)]">Builder</h1>
        {/* Placeholder controls (Builder is undesigned): claude.ai's bare
            28px icons — search and sort — then the one labelled button. */}
        <div className="flex items-center gap-1 shrink-0">
          <Tooltip content="Search">
            <button type="button" aria-label="Search builds" disabled className={`${TOOLBAR_ICON_BTN} ${TOOLBAR_ICON_FILL} disabled:cursor-default`}>
              <MagnifyingGlass className="w-5 h-5" />
            </button>
          </Tooltip>
          <Tooltip content="Sort">
            <button type="button" aria-label="Sort builds" className={`${TOOLBAR_ICON_BTN} ${TOOLBAR_ICON_FILL}`}>
              <ArrowsDownUp className="w-5 h-5" />
            </button>
          </Tooltip>
          <button type="button" className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL_PRIMARY} ml-2`}>
            New build
          </button>
        </div>
      </PageHeader>

      <EmptyState
        klay="blueprint"
        klayLabel="Klay drafting a board"
        title="Looking to build a board?"
        body="Describe what you want to track and we'll set up columns, labels, and starter cards."
        action={
          <button type="button" className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL_PRIMARY}`}>
            New build
          </button>
        }
      />
    </div>
  )
}
