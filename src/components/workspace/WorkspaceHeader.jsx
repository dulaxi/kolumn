import { useState } from 'react'
import { Cube, Pencil } from '@phosphor-icons/react'
import Popover from '../ui/Popover'
import WorkspaceColorPicker from './WorkspaceColorPicker'
import { resolveWorkspaceColor, resolveWorkspaceColorName } from '../../constants/colors'
import { ROW_ICON_BTN } from '../../constants/buttonStyles'
import Tooltip from '../ui/Tooltip'

export default function WorkspaceHeader({
  workspace,
  isOwner,
  memberCount,
  ownerName,
  onRename,
  onIconChange,
}) {
  // `onIconChange` and `workspace.icon` are misnamed historically — the
  // column now stores a color name (see resolveWorkspaceColor). Kept as-is
  // to avoid a cross-cutting rename through the store + RPCs.
  const [pickerOpen, setPickerOpen] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')

  const startRename = () => {
    setNameDraft(workspace.name)
    setEditingName(true)
  }

  const saveRename = async () => {
    const trimmed = nameDraft.trim()
    if (trimmed && trimmed !== workspace.name) await onRename(trimmed)
    setEditingName(false)
  }

  const handleColor = async (name) => {
    setPickerOpen(false)
    await onIconChange(name)
  }

  const color = resolveWorkspaceColor(workspace)

  return (
    <div className="flex items-start gap-4">
      <Popover
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        placement="bottom-start"
        className="shrink-0"
        panel={
          <WorkspaceColorPicker
            value={resolveWorkspaceColorName(workspace)}
            onChange={handleColor}
          />
        }
      >
        <button
          type="button"
          onClick={() => isOwner && setPickerOpen((o) => !o)}
          disabled={!isOwner}
          // Icon tile: raised fill, no border (the card face's tile, at page
          // scale); the owner's hover deepens the fill.
          className={`h-16 w-16 rounded-xl bg-[var(--surface-raised)] flex items-center justify-center transition-colors duration-[var(--dur-hover)] ease-hover focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:shadow-[var(--focus-halo)] focus-visible:outline-[var(--border-focus)] ${
            isOwner ? 'hover:bg-[var(--fill-ghost-hover)] cursor-pointer' : ''
          }`}
          aria-label={isOwner ? 'Change workspace color' : 'Workspace color'}
        >
          <Cube weight="fill" className="w-5 h-5" style={{ color }} />
        </button>
      </Popover>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {editingName ? (
            <input
              // Mounts on Rename; the Rename button unmounts with it, so
              // nothing takes focus back (was a 50ms focus timer, audit DS20).
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={saveRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveRename()
                if (e.key === 'Escape') setEditingName(false)
              }}
              maxLength={64}
              aria-label="Workspace name"
              className="font-heading font-[425] text-page-title text-[var(--text-primary)] bg-transparent border-b border-[var(--border-default)] focus:outline-none focus:border-[var(--border-focus)] min-w-0 flex-1"
            />
          ) : (
            <>
              <h1 className="font-heading font-[425] text-page-title text-[var(--text-primary)] truncate">{workspace.name}</h1>
              {isOwner && (
                <Tooltip content="Rename">
                  <button
                    type="button"
                    onClick={startRename}
                    aria-label="Rename workspace"
                    className={ROW_ICON_BTN}
                  >
                    <Pencil />
                  </button>
                </Tooltip>
              )}
            </>
          )}
        </div>
        <p className="mt-1 text-body text-[var(--text-muted)]">
          {memberCount} member{memberCount !== 1 ? 's' : ''}
          {ownerName ? ` · owned by ${ownerName}` : ''}
        </p>
      </div>
    </div>
  )
}
