/** Bloques de una descripción de Discord: texto normal o cita (`> ` una línea, `>>> ` hasta el final). */
export type MdBlock = { quote: boolean; lines: string[] };

export function parseQuoteBlocks(text: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  const push = (quote: boolean, line: string) => {
    const last = blocks[blocks.length - 1];
    if (last && last.quote === quote) last.lines.push(line);
    else blocks.push({ quote, lines: [line] });
  };
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const multi = /^>>> ?(.*)$/.exec(line);
    if (multi && (line.startsWith('>>> ') || line === '>>>')) {
      push(true, multi[1]);
      for (let j = i + 1; j < lines.length; j++) push(true, lines[j]);
      break;
    }
    if (line.startsWith('> ') || line === '>') push(true, line.slice(2));
    else push(false, line);
  }
  return blocks;
}

/** Tokens de formato en línea reconocidos por la vista previa. */
export const INLINE_MD_RE =
  /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|<@[!&]?\d+>|<#\d+>|@\w+)/g;
