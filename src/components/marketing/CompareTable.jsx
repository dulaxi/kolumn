import { CheckCircle, Minus } from '@phosphor-icons/react'

// Pricing spec §3.5: sticky header, ~52px rows with hairlines, ink filled
// check for yes, faint minus for no, mono strings for values. A real <table>
// so screen readers get row/column semantics; the header sticks under the
// nav (--mk-nav-h: 68 / 84 / 88px). Cell metrics match claude.com's pricing table
// (DESIGN.md §9, 2026-12-07): 14px cells with 16px padding (12px, 16×8 on a
// phone), 15px bold column headers. Icons follow the icon rules (owner pick
// 2026-12-12): 16px, a filled check in --text-primary, a regular minus in
// --text-secondary (never faint).

function Cell({ value }) {
  if (value === true) {
    return <CheckCircle size={16} weight="fill" role="img" aria-label="Included" className="inline-block text-[var(--text-primary)]" />
  }
  if (value === false) {
    return <Minus size={16} role="img" aria-label="Not included" className="inline-block text-[var(--text-secondary)]" />
  }
  return <span className="font-mono text-caption sm:text-body text-[var(--text-secondary)]">{value}</span>
}

export default function CompareTable({ comparison }) {
  const { columns, rows, note } = comparison
  return (
    <div className="max-w-6xl mx-auto">
      <table aria-label="Compare plans" className="w-full border-collapse">
        {/* The header's hairline is a 1px shadow on the thead, not a row
            border: with border-collapse a row border stays in the table
            grid and is left behind when the header sticks. */}
        <thead className="sticky top-(--mk-nav-h) z-10 bg-[var(--surface-page)] shadow-[0_1px_0_var(--border-default)]">
          <tr>
            <th scope="col" className="sr-only">Feature</th>
            {columns.map((name) => (
              <th
                key={name}
                scope="col"
                className="font-bold text-footnote sm:text-prose text-[var(--text-primary)] text-center py-4 px-2 sm:px-4 w-[18%] sm:w-[16%]"
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-[var(--border-subtle)]">
              <th scope="row" className="text-left font-normal text-caption sm:text-body text-[var(--text-primary)] py-4 pr-2 sm:pr-4">
                {row.label}
              </th>
              {row.cells.map((cell, i) => (
                <td key={columns[i]} className="text-center py-4 px-2 sm:px-4 align-middle">
                  <Cell value={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="mt-3 text-caption text-[var(--text-muted)]">{note}</p>}
    </div>
  )
}
