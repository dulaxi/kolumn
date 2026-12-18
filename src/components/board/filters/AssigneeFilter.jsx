import Menu from '../../ui/Menu'
import FilterPill from '../../ui/FilterPill'
import PersonAvatar from '../../PersonAvatar'

export default function AssigneeFilter({ filters, setFilters, assignees }) {
  const selected = filters?.assignee || null

  const select = (value) => {
    setFilters({ ...filters, assignee: selected === value ? null : value })
  }

  return (
    <FilterPill label="Assignee" active={!!selected}>
      {assignees.length === 0 ? (
        // A disabled row, so the menu is never an empty role="menu".
        <div role="menuitem" aria-disabled="true" className="px-2.5 py-2 text-caption text-[var(--text-muted)]">No assignees</div>
      ) : (
        assignees.map((name) => (
          <Menu.Item
            key={name}
            selected={selected === name}
            onSelect={() => select(name)}
            icon={<PersonAvatar name={name} size="xs" />}
          >
            {name}
          </Menu.Item>
        ))
      )}
    </FilterPill>
  )
}
