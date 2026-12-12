import MarketingHero from './MarketingHero'

// The "that slug has no content" state shared by the marketing detail pages
// (blog post, tutorial, support article, customer story). The route registry
// only registers real slugs, so this shows only when an entry loses its
// content; a wrong URL falls to the app's NotFoundPage.
export default function MarketingNotFound({ title, back }) {
  return (
    <MarketingHero
      align="left"
      size="title"
      title={title}
      lead="That page doesn’t exist, or the link is wrong."
      actions={[back]}
    />
  )
}
