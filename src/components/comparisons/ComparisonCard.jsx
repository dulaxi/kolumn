import ContentCard from '../marketing/ContentCard'

// A comparison as a marketing content card: the /compare grid and a
// comparison page's related grid (DESIGN.md §9 Cards).
export default function ComparisonCard({ comparison }) {
  return (
    <ContentCard
      to={`/compare/${comparison.slug}`}
      title={`Kolumn vs ${comparison.name}`}
      body={comparison.hero.subhead}
      linkLabel="Read the comparison"
    />
  )
}
