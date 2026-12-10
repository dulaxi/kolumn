import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import CodeBlock from '../ui/CodeBlock'

// Flattens a react-markdown children tree back to plain text for copying.
function nodeText(node) {
  if (node == null) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (node.props?.children) return nodeText(node.props.children)
  return ''
}

const components = {
  h3: ({ children }) => (
    <h3 className="text-reading leading-[inherit] text-[var(--text-primary)] mt-4 mb-1.5" style={{ fontFamily: 'var(--font-logo)', fontWeight: 500 }}>
      {children}
    </h3>
  ),
  strong: ({ children }) => (
    <strong className="text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-logo)', fontWeight: 500 }}>
      {children}
    </strong>
  ),
  ul: ({ children }) => <ul className="pl-5 my-2 list-disc">{children}</ul>,
  ol: ({ children }) => <ol className="pl-5 my-2 list-decimal">{children}</ol>,
  li: ({ children }) => <li className="my-1">{children}</li>,
  // react-markdown wraps fenced code in <pre>; CodeBlock draws its own, so the
  // outer one is dropped (it would set mono + pre whitespace on the header).
  pre: ({ children }) => <>{children}</>,
  code: ({ children, className }) => {
    const text = nodeText(children)
    // Fenced blocks always carry a trailing newline (mdast appends one to any
    // non-empty value) or a language className; inline code can never contain
    // a newline (CommonMark collapses them to spaces). An EMPTY fenced block
    // has neither — but empty inline code isn't expressible, so empty text
    // means fenced.
    const isBlock = Boolean(className) || text.includes('\n') || text.length === 0
    if (!isBlock) {
      return (
        <code className="bg-[var(--surface-raised)] px-1.5 py-0.5 rounded-md text-footnote leading-[inherit] font-mono">
          {children}
        </code>
      )
    }
    // Fenced code is the app's one code card (pick 49, 2026-12-10): a header
    // with the language and a copy button. mdast's trailing newline is dropped
    // so the card has no blank last line.
    const language = /language-([\w+#.-]+)/.exec(className || '')?.[1]
    return <CodeBlock code={text.replace(/\n$/, '')} language={language} className="my-3" />
  },
  table: ({ children }) => (
    <table className="w-full border-collapse my-3 text-footnote leading-[inherit]">{children}</table>
  ),
  th: ({ children }) => (
    <th className="text-left font-semibold text-[var(--text-primary)] px-2.5 py-1.5 border-b border-[var(--border-default)]">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="text-left px-2.5 py-1.5 border-b border-[var(--border-default)]">{children}</td>
  ),
  a: ({ children, href }) => (
    <a href={href} className="text-[var(--color-logo)] underline" target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  p: ({ children }) => <p className="my-1.5">{children}</p>,
}

export default function MarkdownRenderer({ content }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  )
}
