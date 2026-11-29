import { Children, isValidElement, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import type { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { useI18n } from '../i18n'

/** Renders a ```mermaid fenced block with Mermaid, falling back to the source on error. */
function MermaidDiagram({ chart }: { chart: string }) {
  const idRef = useRef(`mermaid-${Math.random().toString(36).slice(2, 10)}`)
  const [svg, setSvg] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setSvg(null)
    setFailed(false)
    void import('mermaid')
      .then(({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'neutral',
          fontFamily: 'inherit',
        })
        return mermaid.render(idRef.current, chart)
      })
      .then((result) => {
        if (active) setSvg(result.svg)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [chart])

  if (failed) {
    return (
      <pre className="mermaid-fallback">
        <code>{chart}</code>
      </pre>
    )
  }

  return (
    <div className="mermaid-block">
      {svg ? (
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="mermaid-placeholder" aria-hidden="true" />
      )}
    </div>
  )
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

function languageOf(className?: string): string | null {
  const match = /language-([\w-]+)/.exec(className ?? '')
  return match ? match[1] : null
}

/** A highlighted code block with a language chip and a copy-to-clipboard action. */
function CodeBlock({ code, language, children }: { code: string; language: string | null; children: ReactNode }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  const copy = () => {
    if (!navigator.clipboard?.writeText) return
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span className="code-block-lang">{language ?? 'code'}</span>
        <button type="button" className="code-block-copy" onClick={copy} aria-label={t('Copy code')}>
          {copied ? t('Copied') : t('Copy')}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  )
}

/** Turns fenced blocks into either a Mermaid diagram or a styled, highlighted code block. */
function PreBlock({ children }: { children?: ReactNode }) {
  const first = Children.toArray(children)[0]
  if (isValidElement<{ className?: string; children?: ReactNode }>(first)) {
    const className = first.props.className ?? ''
    const code = textOf(first.props.children).replace(/\n$/, '')
    if (className.includes('language-mermaid')) {
      return <MermaidDiagram chart={code} />
    }
    return (
      <CodeBlock code={code} language={languageOf(className)}>
        {first}
      </CodeBlock>
    )
  }
  return <pre>{children}</pre>
}

const components: Components = {
  pre: PreBlock,
}

export function Markdown({ content }: { content: string }) {
  return (
    <div className="lesson-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true, plainText: ['mermaid', 'text'] }]]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
