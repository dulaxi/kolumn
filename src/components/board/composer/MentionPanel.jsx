import { Cards, Hash } from '@phosphor-icons/react'
import { PANEL } from '../../../constants/composer'
import { cn } from '../../../utils/cn'
import PersonAvatar from '../../PersonAvatar'
import Menu from '../../ui/Menu'

const icon = (item) =>
  item.kind === 'person' ? <PersonAvatar name={item.name} id={item.id} size="xs" /> : item.kind === 'section' ? <Hash /> : <Cards />

/** The @ list above the bar: cards, people, sections. The textarea keeps focus. */
export default function MentionPanel({ groups, active, onPick, onHover }) {
  let index = -1
  return (
    <div
      role="listbox"
      aria-label="Mention"
      onMouseDown={(e) => e.preventDefault()}
      className={cn(PANEL, 'absolute bottom-full left-0 mb-2 z-50 p-1.5 w-[320px] max-h-80 overflow-auto')}
    >
      {groups.map((g) => (
        <div key={g.label}>
          <Menu.Label>{g.label}</Menu.Label>
          {g.items.map((item) => {
            index += 1
            const i = index
            return (
              <Menu.Item
                key={`${item.kind}-${item.id}`}
                role="option"
                aria-selected={i === active}
                icon={icon(item)}
                description={item.description || undefined}
                className={i === active ? 'bg-[var(--fill-ghost-hover)]' : ''}
                onMouseEnter={() => onHover(i)}
                onSelect={() => onPick(item)}
              >
                {item.kind === 'person' ? item.name : item.label}
              </Menu.Item>
            )
          })}
        </div>
      ))}
    </div>
  )
}
