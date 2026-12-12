import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import CodeBlock, { INLINE_CODE } from '../ui/CodeBlock'
import { ARTICLE } from './articleStyles'

// A markdown article body (tutorials, support articles) on the one article
// scale (DESIGN.md §9 Articles). Fenced code is the CodeBlock card with its
// language; inline code is INLINE_CODE. Site-internal links route
// client-side; anything else stays a plain anchor.
function isInternal(href) {
  return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//')
}

const components = {
  h2: ({ children }) => <h2 className={ARTICLE.h2}>{children}</h2>,
  h3: ({ children }) => <h3 className={ARTICLE.h3}>{children}</h3>,
  p: ({ children }) => <p className={ARTICLE.body}>{children}</p>,
  ul: ({ children }) => <ul className={`${ARTICLE.list} list-disc`}>{children}</ul>,
  ol: ({ children }) => <ol className={`${ARTICLE.list} list-decimal`}>{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  // A fence arrives as <pre><code class="language-x">…</code></pre>: take the
  // text and language off the inner element, so the inline `code` mapping
  // below never runs inside a block.
  pre: ({ children }) => {
    const codeEl = Array.isArray(children) ? children[0] : children
    const text = String(codeEl?.props?.children ?? '').replace(/\n$/, '')
    const language = /language-([\w-]+)/.exec(codeEl?.props?.className || '')?.[1]
    return <CodeBlock code={text} language={language} />
  },
  code: ({ children }) => <code className={INLINE_CODE}>{children}</code>,
  blockquote: ({ children }) => <blockquote className={ARTICLE.quote}>{children}</blockquote>,
  strong: ({ children }) => <strong className={ARTICLE.strong}>{children}</strong>,
  a: ({ children, href }) =>
    isInternal(href) ? (
      <Link to={href} className={ARTICLE.link}>
        {children}
      </Link>
    ) : (
      <a href={href} className={ARTICLE.link}>
        {children}
      </a>
    ),
}

export default function ArticleMarkdown({ children }) {
  return (
    <div className={ARTICLE.flow}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
}
