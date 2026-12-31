import React from "react";

/**
 * Structured executive Markdown renderer for AI Agent responses.
 * Establishes clear visual hierarchy across section headings, numbered items,
 * sub-bullets (muted labels with high-contrast bold values), code chips, and callouts.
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
          className="rounded-[5px] border border-[var(--outline-variant)] bg-[var(--surface)] px-1.5 py-0.5 font-code text-[11.5px] font-medium text-[var(--primary)]"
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
  let listCounter = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      continue;
    }

    if (/^-{3,}$|^\*{3,}$/.test(trimmed)) {
      listCounter = 0;
      blocks.push(
        <hr key={key++} className="my-3 border-[var(--outline-variant)]" />
      );
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      listCounter = 0;
      blocks.push(
        <h4
          key={key++}
          className="font-display text-[15px] font-bold tracking-[-0.015em] text-[var(--on-surface)] mt-4 pt-3 border-t border-[var(--outline-variant)] first:mt-0 first:pt-0 first:border-t-0"
        >
          {renderInline(headingMatch[1])}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith(">")) {
      blocks.push(
        <div
          key={key++}
          className="mt-2.5 border-l-2 border-[var(--primary)] bg-[var(--primary-container)]/35 px-3.5 py-2.5 rounded-r-[8px] text-[12.5px] leading-relaxed text-[var(--on-surface)]"
        >
          {renderInline(trimmed.replace(/^>\s*/, ""))}
        </div>
      );
      continue;
    }

    // Group consecutive bullet items.
    // Automatically promote standalone header bullets (e.g. "PT Roastery Gayo Mandiri (Bandung)")
    // into crisp bold group headings when followed by "Label: Value" detail bullets.
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      i--;

      const isKvLine = (line: string) =>
        /^([A-Za-zÀ-ÿ0-9\s/()-]{2,28}):\s+(.+)$/.test(line);

      const hasEntityGroups = items.some(
        (item, idx) =>
          !isKvLine(item) && idx < items.length - 1 && isKvLine(items[idx + 1])
      );

      if (hasEntityGroups) {
        const groups: Array<{ title?: string; details: string[] }> = [];
        for (const item of items) {
          if (!isKvLine(item)) {
            groups.push({ title: item, details: [] });
          } else {
            if (groups.length === 0) groups.push({ details: [] });
            groups[groups.length - 1].details.push(item);
          }
        }

        blocks.push(
          <div key={key++} className="flex flex-col divide-y divide-[var(--outline-variant)] my-1">
            {groups.map((grp, gIdx) => {
              const displayNum = grp.title ? ++listCounter : 0;
              return (
              <div key={gIdx} className="py-3 first:pt-1 last:pb-1 flex flex-col gap-1.5">
                {grp.title && (
                  <div className="flex items-start gap-2.5 text-[14px] leading-snug text-[var(--on-surface)]">
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-[var(--primary-container)] font-mono-data text-[11px] font-bold text-[var(--primary)]">
                      {displayNum}
                    </span>
                    <div className="font-display font-bold text-[var(--on-surface)]">
                      {renderInline(grp.title)}
                    </div>
                  </div>
                )}
                {grp.details.length > 0 && (
                  <ul className="list-disc pl-11 space-y-1 text-[13px] leading-[1.55] text-[var(--on-surface-variant)]">
                    {grp.details.map((detail, dIdx) => {
                      const kvMatch =
                        !detail.includes("**") &&
                        detail.match(/^([A-Za-zÀ-ÿ0-9\s/()-]{2,28}):\s+(.+)$/);
                      return (
                        <li key={dIdx} className="marker:text-[var(--outline)]">
                          {kvMatch ? (
                            <>
                              <span className="text-[var(--on-surface-variant)]">
                                {kvMatch[1]}:{" "}
                              </span>
                              <span className="font-medium text-[var(--on-surface)]">
                                {renderInline(kvMatch[2])}
                              </span>
                            </>
                          ) : (
                            renderInline(detail)
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              );
            })}
          </div>
        );
      } else {
        blocks.push(
          <ul
            key={key++}
            className="list-disc pl-6 space-y-1 text-[13px] leading-[1.6] text-[var(--on-surface-variant)]"
          >
            {items.map((item, idx) => {
              const kvMatch =
                !item.includes("**") &&
                item.match(/^([A-Za-zÀ-ÿ0-9\s/()-]{2,28}):\s+(.+)$/);
              return (
                <li key={idx} className="marker:text-[var(--outline)]">
                  {kvMatch ? (
                    <>
                      <span className="text-[var(--on-surface-variant)]">
                        {kvMatch[1]}:{" "}
                      </span>
                      <span className="font-medium text-[var(--on-surface)]">
                        {renderInline(kvMatch[2])}
                      </span>
                    </>
                  ) : (
                    renderInline(item)
                  )}
                </li>
              );
            })}
          </ul>
        );
      }
      continue;
    }

    // Numbered item header (auto-incrementing counter so repeated "1." still renders 1, 2, 3...)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (numMatch) {
      const displayNum = ++listCounter;
      blocks.push(
        <div
          key={key++}
          className="flex items-start gap-2.5 mt-3 first:mt-0 text-[14px] leading-snug text-[var(--on-surface)]"
        >
          <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-[var(--primary-container)] font-mono-data text-[11px] font-bold text-[var(--primary)]">
            {displayNum}
          </span>
          <div className="font-display font-bold">{renderInline(numMatch[2])}</div>
        </div>
      );
      continue;
    }

    listCounter = 0;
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
