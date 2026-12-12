import { Link } from 'react-router-dom'
import FaqItem from './FaqItem'
import MarketingSection, { SectionHeading } from './MarketingSection'

// The FAQ block (DESIGN.md §9 FAQ): centred h2, a 640px column of FaqItem
// rows. A band where the page alternates; on the page surface when the
// closing band comes straight after it, so two bands never touch
// (owner pick 2026-12-12). An item may carry `link: { label, to }`, set
// after its answer.
export default function FaqSection({ items, title = 'Frequently asked questions', band = false, padTop = false }) {
  if (!items?.length) return null
  return (
    <MarketingSection band={band} padTop={padTop}>
      <SectionHeading title={title} />
      <div className="flex flex-col max-w-[40rem] mx-auto">
        {items.map((item, i) => (
          <FaqItem
            key={item.q}
            index={i}
            question={item.q}
            answer={
              item.link ? (
                <>
                  {item.a}{' '}
                  <Link to={item.link.to} className="underline underline-offset-2">
                    {item.link.label}
                  </Link>
                </>
              ) : (
                item.a
              )
            }
          />
        ))}
      </div>
    </MarketingSection>
  )
}
