export function formatMarkdown(text, selection, action) {
  const start = Math.max(0, Math.min(text.length, selection.start));
  const end = Math.max(start, Math.min(text.length, selection.end));
  const chosen = text.slice(start, end) || 'text';
  const wrappers = { Bold: ['**', '**'], Italic: ['*', '*'], Code: ['`', '`'], Link: ['[', '](https://example.com)'] };
  const prefixes = { Heading: '## ', List: '- ', Quote: '> ' };
  const inserted = wrappers[action] ? wrappers[action][0] + chosen + wrappers[action][1] :
    (start > 0 && text[start - 1] !== '\n' ? '\n' : '') + prefixes[action] + chosen;
  return { text: text.slice(0, start) + inserted + text.slice(end), selection: { start, end: start + inserted.length } };
}

export function inlineMarkdown(text) {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  return text.split(pattern).filter(Boolean).map(part => {
    if (part.startsWith('**') && part.endsWith('**')) return { type: 'bold', text: part.slice(2, -2) };
    if (part.startsWith('*') && part.endsWith('*')) return { type: 'italic', text: part.slice(1, -1) };
    if (part.startsWith('`') && part.endsWith('`')) return { type: 'code', text: part.slice(1, -1) };
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    return link ? { type: 'link', text: link[1], url: link[2] } : { type: 'text', text: part };
  });
}

export function markdownBlocks(text) {
  let fenced = false;
  const blocks = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) { fenced = !fenced; continue; }
    blocks.push({ code: fenced, heading: !fenced && /^#{1,6}\s/.test(line), text: fenced ? line :
      line.replace(/^#{1,6}\s/, '').replace(/^[-*]\s/, '• ').replace(/^>\s?/, '❯ ') });
  }
  return blocks;
}
