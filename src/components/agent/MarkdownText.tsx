import React from "react";

/**
 * Lightweight, safe Markdown renderer for AI Agent responses.
 * Renders headings, bold, italic, inline code, bullet/numbered lists,
 * blockquotes, and horizontal rules cleanly without raw markdown symbols.
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[var(--on-surface)]">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="rounded-[5px] bg-[var(--surface-container)] px-1.5 py-0.5 font-code text-[12px] text-[var(--on-surface)]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push(
        <em key={key++} className="italic text-[var(--on-surface-variant)]">
          {raw.slice(1, -1)}
        </em>
      );
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

export function MarkdownText({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let key = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      continue;
    }

    if (/^-{3,}$|^\*{3,}$/.test(trimmed)) {
      blocks.push(
        <hr key={key++} className="my-2.5 border-[var(--outline-variant)]" />
      );
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <p
          key={key++}
          className="font-display text-[14px] font-bold text-[var(--on-surface)] mt-2.5 first:mt-0"
        >
          {renderInline(headingMatch[1])}
        </p>
      );
      continue;
    }

    if (trimmed.startsWith(">")) {
      blocks.push(
        <div
          key={key++}
          className="mt-2 border-l-2 border-[var(--primary)] bg-[var(--surface)] px-3 py-2 rounded-r-[6px] text-[12.5px] leading-relaxed text-[var(--on-surface)]"
        >
          {renderInline(trimmed.replace(/^>\s*/, ""))}
        </div>
      );
      continue;
    }

    // Group consecutive bullet items
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      i--;
      blocks.push(
        <ul
          key={key++}
          className="list-disc pl-5 space-y-1 text-[13.5px] leading-[1.6] text-[var(--on-surface)]"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered item line (keep clean with bold prefix)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (numMatch) {
      blocks.push(
        <p
          key={key++}
          className="text-[13.5px] leading-[1.6] text-[var(--on-surface)] mt-1.5 first:mt-0"
        >
          <span className="font-mono-data font-semibold mr-1.5">
            {numMatch[1]}.
          </span>
          {renderInline(numMatch[2])}
        </p>
      );
      continue;
    }

    blocks.push(
      <p
        key={key++}
        className="text-[13.5px] leading-[1.65] text-[var(--on-surface)]"
      >
        {renderInline(trimmed)}
      </p>
    );
  }

  return <div className="flex flex-col gap-1.5">{blocks}</div>;
}
