import * as React from "react"

type MarkdownBlock =
  | { type: "paragraph"; lines: string[] }
  | { type: "unordered_list"; items: string[] }
  | { type: "ordered_list"; items: string[] }

const UNORDERED_LIST_ITEM = /^\s*[-*•]\s+(.*)$/
const ORDERED_LIST_ITEM = /^\s*\d+[.)]\s+(.*)$/
const INLINE_TOKEN = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`)/g

/**
 * Parse a safe subset of Markdown into blocks. Raw HTML is deliberately never
 * interpreted; it stays as plain text and is escaped by React when rendered.
 */
export function parseMarkdownBlocks(content: string): MarkdownBlock[] {
  const lines = content.replace(/\r\n?/g, "\n").split("\n")
  const blocks: MarkdownBlock[] = []

  let paragraphLines: string[] = []
  let listType: "unordered_list" | "ordered_list" | null = null
  let listItems: string[] = []

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", lines: paragraphLines })
      paragraphLines = []
    }
  }

  const flushList = () => {
    if (listType && listItems.length > 0) {
      blocks.push({ type: listType, items: listItems })
    }
    listType = null
    listItems = []
  }

  for (const line of lines) {
    if (line.trim() === "") {
      flushParagraph()
      flushList()
      continue
    }

    const unorderedMatch = line.match(UNORDERED_LIST_ITEM)
    if (unorderedMatch) {
      flushParagraph()
      if (listType !== "unordered_list") flushList()
      listType = "unordered_list"
      listItems.push(unorderedMatch[1] ?? "")
      continue
    }

    const orderedMatch = line.match(ORDERED_LIST_ITEM)
    if (orderedMatch) {
      flushParagraph()
      if (listType !== "ordered_list") flushList()
      listType = "ordered_list"
      listItems.push(orderedMatch[1] ?? "")
      continue
    }

    if (listType) flushList()
    paragraphLines.push(line.trim())
  }

  flushParagraph()
  flushList()

  return blocks
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(INLINE_TOKEN)

  return parts
    .filter((part) => part.length > 0)
    .map((part, index) => {
      const key = `${keyPrefix}-${index}`

      if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={key} className="font-semibold">
            {renderInline(part.slice(2, -2), key)}
          </strong>
        )
      }

      if (part.length > 4 && part.startsWith("__") && part.endsWith("__")) {
        return (
          <strong key={key} className="font-semibold">
            {renderInline(part.slice(2, -2), key)}
          </strong>
        )
      }

      if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={key}
            className="rounded bg-charcoal/5 px-1 py-0.5 font-mono text-[0.85em]"
          >
            {part.slice(1, -1)}
          </code>
        )
      }

      return <React.Fragment key={key}>{part}</React.Fragment>
    })
}

function renderLines(lines: string[], keyPrefix: string): React.ReactNode[] {
  return lines.flatMap((line, lineIndex) => {
    const nodes: React.ReactNode[] = [
      <React.Fragment key={`${keyPrefix}-line-${lineIndex}`}>
        {renderInline(line, `${keyPrefix}-inline-${lineIndex}`)}
      </React.Fragment>,
    ]
    if (lineIndex < lines.length - 1) {
      nodes.push(<br key={`${keyPrefix}-br-${lineIndex}`} />)
    }
    return nodes
  })
}

/**
 * Renders assistant Markdown (paragraphs, bold, inline code, bullet/ordered
 * lists, and line breaks) as React elements. No raw HTML is injected.
 */
export function AssistantMarkdown({
  content,
  className = "space-y-2",
}: {
  content: string
  className?: string
}) {
  const blocks = parseMarkdownBlocks(content)
  if (blocks.length === 0) return null

  return (
    <div className={className}>
      {blocks.map((block, blockIndex) => {
        const key = `block-${blockIndex}`

        if (block.type === "paragraph") {
          return <p key={key}>{renderLines(block.lines, key)}</p>
        }

        if (block.type === "unordered_list") {
          return (
            <ul key={key} className="list-disc space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-item-${itemIndex}`}>
                  {renderInline(item, `${key}-item-${itemIndex}`)}
                </li>
              ))}
            </ul>
          )
        }

        return (
          <ol key={key} className="list-decimal space-y-1 pl-5">
            {block.items.map((item, itemIndex) => (
              <li key={`${key}-item-${itemIndex}`}>
                {renderInline(item, `${key}-item-${itemIndex}`)}
              </li>
            ))}
          </ol>
        )
      })}
    </div>
  )
}
