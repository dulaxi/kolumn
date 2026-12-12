import { useParams } from 'react-router-dom'
import ArticleLayout from '../../components/marketing/ArticleLayout'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import MarketingNotFound from '../../components/marketing/MarketingNotFound'
import Prose from '../../components/marketing/Prose'
import { MK_TAG } from '../../components/marketing/articleStyles'
import PostCard from '../../components/blog/PostCard'
import { getPost, relatedPosts, blogTagLabel } from '../../content/blog'

// /blog/<slug> — one component renders any post. Spec:
// docs/superpowers/specs/marketing/blog.md §3 (post). Posts are undated —
// no publication date or author name is shown, because none exist honestly,
// so the meta row is the tag alone. Article header + body: ArticleLayout
// (DESIGN.md §9).
export default function BlogPostPage({ slug: slugProp }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const post = getPost(slug)

  if (!post) {
    return <MarketingNotFound title="Post not found" back={{ label: 'Back to the blog', to: '/blog' }} />
  }

  const related = relatedPosts(post)

  return (
    <>
      <ArticleLayout
        crumbs={[{ label: 'Blog', to: '/blog' }, { label: post.title }]}
        title={post.title}
        lead={post.summary}
        meta={<span className={MK_TAG}>{blogTagLabel(post.tag)}</span>}
      >
        <Prose blocks={post.body} />
      </ArticleLayout>

      <RelatedSection title="More from the blog" count={related.length}>
        {related.map((p, i) => (
          <PostCard key={p.slug} post={p} index={i} />
        ))}
      </RelatedSection>

      <ClosingCta
        title="Try the thing the posts are about."
        lead="Free to start. Every board feature, no card required."
        primary={{ label: 'Start a board', to: '/onboarding' }}
        secondary={{ label: 'See pricing', to: '/pricing' }}
      />
    </>
  )
}
