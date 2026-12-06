function hasOddPrecedingBackslashes(text: string, index: number): boolean {
  let count = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i -= 1) {
    count += 1;
  }
  return count % 2 === 1;
}

function escapePipesInMath(inner: string): string {
  let out = '';
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '|' && !hasOddPrecedingBackslashes(inner, i)) {
      out += '\\vert ';
    } else {
      out += inner[i];
    }
  }
  return out;
}

function escapePipesInInlineCode(inner: string): string {
  let out = '';
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '|' && !hasOddPrecedingBackslashes(inner, i)) {
      out += '\\|';
    } else {
      out += inner[i];
    }
  }
  return out;
}

function normalizeTableRow(line: string): string {
  let out = '';
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Respect backslash escapes outside inline code spans
    if (ch === '\\') {
      if (i + 1 < line.length) {
        out += line.slice(i, i + 2);
        i += 2;
      } else {
        out += ch;
        i += 1;
      }
      continue;
    }

    // Inline code span: `...` or ``...``
    if (ch === '`') {
      let tickLen = 0;
      while (i + tickLen < line.length && line[i + tickLen] === '`') {
        tickLen += 1;
      }
      let j = i + tickLen;
      let closeIdx = -1;
      while (j < line.length) {
        if (line[j] === '`') {
          let runLen = 0;
          while (j + runLen < line.length && line[j + runLen] === '`') {
            runLen += 1;
          }
          if (runLen === tickLen) {
            closeIdx = j;
            break;
          }
          j += runLen;
        } else {
          j += 1;
        }
      }
      if (closeIdx !== -1) {
        const delim = '`'.repeat(tickLen);
        const inner = line.slice(i + tickLen, closeIdx);
        out += `${delim}${escapePipesInInlineCode(inner)}${delim}`;
        i = closeIdx + tickLen;
        continue;
      }
      out += line.slice(i, i + tickLen);
      i += tickLen;
      continue;
    }

    // Display math $$...$$ or inline math $...$ following Pandoc/remark-math boundaries
    if (ch === '$') {
      if (line[i + 1] === '$') {
        let j = i + 2;
        let closeIdx = -1;
        while (j < line.length - 1) {
          if (line[j] === '\\') {
            j += 2;
            continue;
          }
          if (line[j] === '$' && line[j + 1] === '$') {
            closeIdx = j;
            break;
          }
          j += 1;
        }
        if (closeIdx !== -1) {
          const inner = line.slice(i + 2, closeIdx);
          out += `$$${escapePipesInMath(inner)}$$`;
          i = closeIdx + 2;
          continue;
        }
      } else {
        const nextChar = line[i + 1];
        if (nextChar !== undefined && !/\s/.test(nextChar)) {
          let j = i + 1;
          let closeIdx = -1;
          while (j < line.length) {
            if (line[j] === '\\') {
              j += 2;
              continue;
            }
            if (line[j] === '$') {
              const prevChar = line[j - 1];
              const afterChar = line[j + 1];
              const isDouble = afterChar === '$';
              const validClose =
                !isDouble &&
                prevChar !== undefined &&
                !/\s/.test(prevChar) &&
                (afterChar === undefined || !/[0-9]/.test(afterChar));
              if (validClose) {
                closeIdx = j;
              }
              // Either valid closing $ found, or another unescaped $ (e.g. next currency cell) aborts candidate
              break;
            }
            j += 1;
          }
          if (closeIdx !== -1) {
            const inner = line.slice(i + 1, closeIdx);
            out += `$${escapePipesInMath(inner)}$`;
            i = closeIdx + 1;
            continue;
          }
        }
      }
    }

    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Escapes unescaped `|` characters inside valid paired `$...$` / `$$...$$` math spans
 * and `` `...` `` inline code spans on GFM Markdown table rows so `remark-gfm`
 * does not split cells prematurely. Leaves fenced code blocks and currency/hex tokens untouched.
 */
export function normalizeMarkdownTablesWithMath(markdown: string): string {
  if (!markdown || (!markdown.includes('|') && !markdown.includes('$') && !markdown.includes('`'))) {
    return markdown;
  }

  const lines = markdown.split('\n');
  let fenceChar: '`' | '~' | null = null;
  let fenceLen = 0;

  const normalized = lines.map((rawLine) => {
    const hasCr = rawLine.endsWith('\r');
    const line = hasCr ? rawLine.slice(0, -1) : rawLine;

    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const marker = fenceMatch[1]!;
      const rest = fenceMatch[2] ?? '';
      const markerChar = marker[0] as '`' | '~';
      if (fenceChar === null) {
        if (markerChar === '`' && rest.includes('`')) {
          // Info string with backticks is not a valid CommonMark backtick fence
        } else {
          fenceChar = markerChar;
          fenceLen = marker.length;
        }
        return rawLine;
      }
      if (markerChar === fenceChar && marker.length >= fenceLen && /^\s*$/.test(rest)) {
        fenceChar = null;
        fenceLen = 0;
      }
      return rawLine;
    }

    if (fenceChar !== null) {
      return rawLine;
    }

    if (/^\s*\|.*\|\s*$/.test(line) && (line.includes('$') || line.includes('`'))) {
      const fixed = normalizeTableRow(line);
      return hasCr ? `${fixed}\r` : fixed;
    }

    return rawLine;
  });

  return normalized.join('\n');
}
