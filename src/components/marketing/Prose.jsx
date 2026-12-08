// Shared body renderer for the content-block system used by blog posts and
// customer stories (src/content/{blog,customers}.js). Deliberately NOT a
// markdown pipeline — every article body here is a plain JS array of
// blocks: { type: 'heading' | 'paragraph' | 'list' | 'code', ... }. This
// keeps content in ordinary data modules (no build-time markdown dep)
// while the existing prerenderer picks these pages up unchanged.
//
// Tutorials moved off this block system to markdown bodies (see
// src/content/tutorials.js, src/lib/content.js) — TutorialPage.jsx now
// renders via react-markdown, with its own component map styled to match
// the type scale below exactly. If blog/customers ever move to markdown
// too, they should follow that same pattern rather than reintroducing a
// block system.
//
// Block shapes:
//   { type: 'heading', level: 2 | 3, text }
//   { type: 'paragraph', text, quote?: boolean }   // quote: true renders as a pull quote
//   { type: 'list', items: string[], ordered?: boolean }
//   { type: 'code', text }
//
import { ARTICLE } from './articleStyles'

// Type scale matches claude.com's articles (DESIGN.md §9, 2026-12-07):
// body 20/32 (19 on a phone), h2 36 (28 phone) with 54px above and 18px
// below, h3 24, list items 10px apart, link underline 3px below the text.
// Blocks sit in a gap-5 (20px) column, so the heading margins below are
// the measured margin minus that gap. TutorialPage's markdown map uses the
// same ARTICLE classes (./articleStyles.js), so the two renderers can't drift apart.

function Heading({ level, text }) {
  if (level === 3) return <h3 className={ARTICLE.h3}>{text}</h3>
  return <h2 className={ARTICLE.h2}>{text}</h2>
}

function Paragraph({ text, quote }) {
  if (quote) {
    return (
      <blockquote className={ARTICLE.quote}>
        {text}
      </blockquote>
    )
  }
  return <p className={ARTICLE.body}>{text}</p>
}

function ListBlock({ items, ordered }) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className={`${ARTICLE.list} ${ordered ? 'list-decimal' : 'list-disc'}`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </Tag>
  )
}

function CodeBlock({ text }) {
  return (
    <pre className="font-mono text-[14px] leading-6 text-[var(--text-primary)] bg-[var(--surface-input)] border border-[var(--border-default)] rounded-lg p-4 overflow-x-auto whitespace-pre-wrap">
      {text}
    </pre>
  )
}

function Block({ block }) {
  switch (block.type) {
    case 'heading':
      return <Heading level={block.level || 2} text={block.text} />
    case 'list':
      return <ListBlock items={block.items} ordered={block.ordered} />
    case 'code':
      return <CodeBlock text={block.text} />
    case 'paragraph':
    default:
      return <Paragraph text={block.text} quote={block.quote} />
  }
}

export default function Prose({ blocks, className = '' }) {
  if (!blocks || blocks.length === 0) return null
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  )
}
