import { useRef, useState } from 'react'
import { CalendarBlank, EnvelopeSimple, GoogleDriveLogo, NotePencil, Paperclip, Plug, Plus } from '@phosphor-icons/react'
import Button from '../../ui/Button'
import Menu from '../../ui/Menu'
import Tooltip from '../../ui/Tooltip'
import ConnectorDialog from './ConnectorDialog'

const CONNECTORS = [
  { name: 'Gmail', icon: <EnvelopeSimple /> },
  { name: 'Google Drive', icon: <GoogleDriveLogo /> },
  { name: 'Google Calendar', icon: <CalendarBlank /> },
]

/**
 * The + button and its menu: files, board instructions, and connectors
 * (which say so — they are not built yet). The file input lives outside the
 * menu panel so closing the menu cannot unmount it before it reports.
 */
export default function PlusMenu({ open, onOpenChange, onFiles, onInstructions, disabled = false }) {
  const inputRef = useRef(null)
  const [connector, setConnector] = useState(null)

  return (
    <>
      <Menu
        open={open}
        onOpenChange={onOpenChange}
        placement="top-start"
        panelClassName="w-[320px]"
        panel={
          <>
            <Menu.Item icon={<Paperclip />} onSelect={() => { onOpenChange(false); inputRef.current?.click() }}>
              Add files or photos
            </Menu.Item>
            <Menu.Item
              icon={<NotePencil />}
              description="How Kolumn should work on this board"
              onSelect={() => { onOpenChange(false); onInstructions?.() }}
            >
              Board instructions
            </Menu.Item>
            <Menu.Divider />
            <Menu.Sub label="Add from connectors" icon={<Plug />}>
              {CONNECTORS.map((c) => (
                <Menu.Item
                  key={c.name}
                  icon={c.icon}
                  description="Not connected yet"
                  onSelect={() => { onOpenChange(false); setConnector(c.name) }}
                >
                  {c.name}
                </Menu.Item>
              ))}
            </Menu.Sub>
          </>
        }
      >
        <Tooltip content="Add to the board">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Add to the board"
            aria-haspopup="menu"
            aria-expanded={open}
            disabled={disabled}
            onClick={() => onOpenChange(!open)}
          >
            <Plus size={20} />
          </Button>
        </Tooltip>
      </Menu>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        aria-label="Choose files"
        data-testid="composer-file-input"
        onChange={(e) => { onFiles(Array.from(e.target.files || [])); e.target.value = '' }}
      />
      <ConnectorDialog name={connector} onClose={() => setConnector(null)} />
    </>
  )
}
