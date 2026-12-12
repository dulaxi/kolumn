import { Link } from 'react-router-dom'
import TemplateIcon from './TemplateIcon'
import { templateCardCount } from '../../content/templates'

// Gallery + "More like this" tile — templates spec §G3 / §D5. bg-card, a
// marketing small tile (DESIGN.md §9: 16px, p-4), column-title strip
// standing in for a screenshot preview. Focus is the real outline. Title in
// the heading face at `text-heading`, like every marketing card title
// (DESIGN.md §9, owner pick 2026-12-12).
export default function TemplateTile({ template }) {
  const cardCount = templateCardCount(template)
  return (
    <Link
      to={`/templates/${template.slug}`}
      className="group flex flex-col gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 hover:bg-[var(--surface-raised)] transition-colors duration-(--dur-hover-long) focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:shadow-[var(--focus-halo)] focus-visible:outline-[var(--border-focus)]"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--surface-raised)] shrink-0">
          <TemplateIcon name={template.icon} size={20} className="text-[var(--text-primary)]" />
        </span>
        <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)]">{template.name}</h3>
      </div>
      <p className="text-footnote text-[var(--text-secondary)] leading-relaxed line-clamp-2">{template.description}</p>
      <div className="flex flex-wrap gap-1.5">
        {template.columns.map((col) => (
          <span
            key={col.title}
            className="font-mono text-micro leading-[inherit] px-1.5 py-0.5 rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)] truncate max-w-[8rem]"
          >
            {col.title}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between pt-0.5 text-caption text-[var(--text-muted)]">
        <span>
          {template.use === 'team' ? 'Team' : 'Personal'} · {template.area}
        </span>
        <span>{cardCount} starter card{cardCount === 1 ? '' : 's'}</span>
      </div>
    </Link>
  )
}
