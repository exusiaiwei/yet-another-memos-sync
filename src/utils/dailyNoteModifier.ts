import { mergeTodoStates } from './todoStateManager';
import { headingTitle, markdownHeadings, memoListItem } from './markdownSections';

export type SyncMode = 'smart' | 'incremental' | 'force';

interface MemoBlock {
  start: number;
  end: number;
  id: string;
}

export interface NoteUpdate {
  content: string;
  deletions: string[];
}

export class SyncSectionError extends Error {}

// Only recognize complete YAMS list items and callouts. An arbitrary numeric
// Obsidian block ID, or a fenced example, is not permission to edit a line.
const callout = /^> \[!(?:info|tip|warning|note)\] (?:(?:🌅|☀️|🌆|🌙|⏰) )?\d\d:\d\d - (?:早晨|中午|傍晚|夜晚)$/u;

function findBlocks(lines: string[]): MemoBlock[] {
  const blocks: MemoBlock[] = [];
  let fence = '';
  for (let i = 0; i < lines.length; i++) {
    const marker = lines[i].match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && lines[i].trim() === marker) fence = '';
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const match = memoListItem.exec(lines[i]);
    if (match) {
      let end = i + 1;
      while (end < lines.length && lines[end].startsWith('  ')) end++;
      blocks.push({ start: i, end, id: match[1] });
      i = end - 1;
    } else if (callout.test(lines[i])) {
      const start = i;
      while (i + 1 < lines.length && lines[i + 1].startsWith('>') && !callout.test(lines[i + 1])) {
        i++;
        const id = lines[i].match(/^> \^(\d+)\s*$/)?.[1];
        if (id) {
          blocks.push({ start, end: i + 1, id });
          break;
        }
      }
    }
  }
  return blocks;
}

// Only propose removal when the block ID also denotes this daily note's
// local date. Short hand-written IDs and time-zone mismatches are left alone.
function isLocalDay(id: string, date: string): boolean {
  const local = new Date(Number(id) * 1000);
  return [local.getFullYear(), String(local.getMonth() + 1).padStart(2, '0'),
    String(local.getDate()).padStart(2, '0')].join('-') === date;
}

export class DailyNoteModifier {
  constructor(private dailyMemosHeader: string) {}

  plan(original: string, date: string, fetched: Record<string, string>, mode: SyncMode): NoteUpdate {
    const headings = markdownHeadings(original);
    const level = this.dailyMemosHeader.trim().match(/^(#{1,6})\s/)?.[1].length ?? 1;
    const matches = headings.filter(h => h.level === level && h.title === headingTitle(this.dailyMemosHeader));
    const unchanged = { content: original, deletions: [] };
    const ids = Object.keys(fetched);
    if (!matches.length && !ids.length) return unchanged;
    if (matches.length !== 1) throw new SyncSectionError(date);

    const from = matches[0].end;
    const to = headings.find(h => h.start >= from)?.start ?? original.length;
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    const lines = original.slice(from, to).split(/\r?\n/);
    const blocks = findBlocks(lines);
    const existing = new Set(blocks.map(block => block.id));
    if (existing.size !== blocks.length) throw new SyncSectionError(date);
    if (!ids.length && !blocks.length) return unchanged;
    const additions = ids.filter(id => !existing.has(id)).sort((a, b) => Number(a) - Number(b));
    if (mode === 'incremental' && !additions.length) return unchanged;
    const deletions: string[] = [];
    const output: string[] = [];
    let next = 0;
    let offset = 0;
    const append = (entry: string) => {
      if (entry.startsWith('>') && output[output.length - 1]?.startsWith('>')) output.push('');
      output.push(entry.replace(/\n/g, eol));
    };

    for (const { id, start, end } of blocks) {
      for (let i = offset; i < start; i++) output.push(lines[i]);
      offset = end;
      while (next < additions.length && Number(additions[next]) < Number(id)) append(fetched[additions[next++]]);
      const local = lines.slice(start, end).join('\n');
      if (id in fetched) {
        append(mode === 'incremental' ? local : mergeTodoStates(local, fetched[id]));
      } else if (mode === 'force' && isLocalDay(id, date)) {
        deletions.push(local);
      } else {
        append(local);
      }
    }

    if (!blocks.length) {
      // Put new entries before existing free text, never inside a code fence.
      if (lines[0] === '' && lines[1] === '') offset = 1;
      output.push('');
    }
    while (next < additions.length) append(fetched[additions[next++]]);
    if (!blocks.length && lines[0] !== '') output.push('');
    for (let i = offset; i < lines.length; i++) output.push(lines[i]);
    const prefix = original.slice(0, from);
    const content = prefix + (prefix.endsWith('\n') ? '' : eol) + output.join(eol) + original.slice(to);
    return { content, deletions };
  }
}
