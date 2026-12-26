export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

/**
 * Greedy word wrap to `width` characters, at most `maxLines` lines; the last
 * line ends with an ellipsis when text is cut.
 */
export function wrapText(text: string, width: number, maxLines: number): Array<string> {
  const lines: Array<string> = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line)
      line = word
    } else {
      line = line ? `${line} ${word}` : word
    }
  }
  if (line) {
    lines.push(line)
  }
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]!
    // Make room for the ellipsis by dropping words, never the only one.
    while (last.length + 1 > width && last.includes(' ')) {
      last = last.replace(/\s+\S+$/, '')
    }
    kept[maxLines - 1] = `${last}…`
    return kept
  }
  return lines
}
