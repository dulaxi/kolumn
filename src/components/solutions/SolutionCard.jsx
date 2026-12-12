import DynamicIcon from '../board/DynamicIcon'
import ContentCard from '../marketing/ContentCard'

// A solution as a marketing content card: the /solutions grid and a
// solution page's related grid (DESIGN.md §9 Cards).
export default function SolutionCard({ solution }) {
  return (
    <ContentCard
      to={`/solutions/${solution.slug}`}
      icon={<DynamicIcon name={solution.icon} className="w-6 h-6" />}
      title={solution.name}
      body={solution.blurb}
      linkLabel="See the board"
    />
  )
}
