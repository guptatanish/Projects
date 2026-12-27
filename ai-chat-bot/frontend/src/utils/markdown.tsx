// Phase 9.6 Shared Markdown Renderer — Used by MessageBubble & MessageInput preview

import { Fragment, type ReactNode } from 'react';

function isSafeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim().toLowerCase();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:')
  );
}

// Parses inline Markdown: [links](url), **bold**, *italic*, and `inline code`
export function renderInlineMarkdown(text: string): ReactNode[] {
  const pattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
  const tokens = text.split(pattern);

  return tokens.map((token, index) => {
    if (!token) return null;

    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeUrl(href)) {
        return (
          <a
            key={index}
            href={href.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-300 underline underline-offset-2 hover:text-indigo-200"
          >
            {label}
          </a>
        );
      }
      return <Fragment key={index}>{label}</Fragment>;
    }

    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={index} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }

    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={index} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }

    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-800 text-indigo-200 font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    return <Fragment key={index}>{token}</Fragment>;
  });
}

function splitTableRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparatorRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(trimmed);
}

interface MarkdownContentProps {
  content: string;
  compact?: boolean;
}

// Renders block-level Markdown: fenced code with language tag, headings (#–####), tables, blockquotes, HR, lists, paragraphs
export function MarkdownContent({ content, compact = false }: MarkdownContentProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const elements: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      elements.push(
        <div
          key={`code-${i}`}
          className="my-2.5 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100"
        >
          {lang && (
            <div className="px-3 py-1 bg-slate-900 border-b border-slate-800 text-[10px] font-mono uppercase tracking-wide text-slate-400">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3 text-xs font-mono leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Blank line
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="my-3 border-slate-800" />);
      i += 1;
      continue;
    }

    // Headings (# to ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const sizeClass =
        level === 1
          ? 'text-base'
          : level === 2
            ? 'text-[15px]'
            : 'text-sm';
      elements.push(
        <p
          key={`h-${i}`}
          className={`font-semibold text-white mt-2.5 mb-1 ${sizeClass}`}
        >
          {renderInlineMarkdown(headingText)}
        </p>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 border-l-3 border-slate-700 pl-3 text-slate-300 italic space-y-1"
        >
          {quoteLines.map((q, idx) => (
            <p key={idx}>{renderInlineMarkdown(q)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorRow(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(splitTableRow(lines[i]));
        i += 1;
      }
      elements.push(
        <div
          key={`tbl-${i}`}
          className="my-2.5 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/80"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900 text-slate-400">
                {headers.map((header, idx) => (
                  <th key={idx} className="py-2 px-3 font-semibold">
                    {renderInlineMarkdown(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="py-1.5 px-3 align-top">
                      {renderInlineMarkdown(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list (supports simple 2+ space indented sub-items)
    if (/^\s*[-*•]\s+/.test(line)) {
      const listItems: { text: string; nested: boolean }[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        const current = lines[i];
        const nested = /^\s{2,}[-*•]\s+/.test(current);
        listItems.push({
          text: current.trim().replace(/^[-*•]\s+/, ''),
          nested,
        });
        i += 1;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-1.5 list-disc pl-5 space-y-1 text-slate-200">
          {listItems.map((item, idx) => (
            <li
              key={idx}
              className={`leading-relaxed ${item.nested ? 'ml-4 list-[circle]' : ''}`}
            >
              {renderInlineMarkdown(item.text)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const orderedItems: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        orderedItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      elements.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal pl-5 space-y-1 text-slate-200">
          {orderedItems.map((itemText, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(itemText)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Standard paragraph line
    elements.push(
      <p
        key={`p-${i}`}
        className={`${compact ? 'my-1' : 'my-1.5'} first:mt-0 last:mb-0 leading-relaxed`}
      >
        {renderInlineMarkdown(line)}
      </p>
    );
    i += 1;
  }

  return <div className="text-sm text-slate-200">{elements}</div>;
}
