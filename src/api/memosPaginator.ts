import { moment } from 'obsidian';
import { APIClient, ListMemosPage, Memo, TagFilter } from '../types';
import { t } from '../i18n/translationManager';
import { MemoFormat, transformMemoToMarkdown } from '../utils/memoTransformer';
import { matchesTagFilter } from '../utils/tagFilter';
import { MemosHttpError } from './memosClient';

const PAGE_SIZE = 200;
const MAX_PAGES = 200;

function extractTimestamp(memo: Memo): number {
  const numeric = memo.timestamp ?? memo.createdTs;
  if (typeof numeric === 'number') return numeric;
  const raw = memo.createTime ?? memo.createdAt;
  return typeof raw === 'string' ? moment(raw, moment.ISO_8601, true).unix() : NaN;
}

export interface MemosWindow {
  dailyMemosByDay: Record<string, Record<string, string>>;
  cutoffTimestamp: number;
}

// Creation time is editable. A high-water mark would lose backdated memos
// and let a future memo hide everything created before that date (PR #8).
export class SimpleMemosPaginator {
  constructor(
    private client: APIClient,
    private format: MemoFormat,
    private syncDaysLimit: number,
    private tagFilter?: TagFilter,
  ) {}

  async collect(): Promise<MemosWindow> {
    const dailyMemosByDay: MemosWindow['dailyMemosByDay'] = {};
    const cutoffTimestamp = this.syncDaysLimit > 0
      ? moment().subtract(this.syncDaysLimit, 'days').startOf('day').unix()
      : 0;
    const filters = cutoffTimestamp > 0
      ? [`created_ts >= timestamp(${cutoffTimestamp})`, `created_ts >= ${cutoffTimestamp}`, '']
      : [''];
    let filter = filters.shift();
    let pageToken = '';
    const seenTokens = new Set<string>();

    // Never return a partial window. No daily notes are touched until all
    // pages have been validated, including pages after a filter fallback.
    for (;;) {
      let page: ListMemosPage;
      try {
        page = await this.client.listMemos({ pageSize: PAGE_SIZE, pageToken, filter });
      } catch (error) {
        if (!pageToken && filters.length && error instanceof MemosHttpError && error.status === 400) {
          filter = filters.shift();
          continue;
        }
        throw error;
      }

      for (const memo of page.memos) {
        const timestamp = extractTimestamp(memo);
        if (!Number.isSafeInteger(timestamp) || timestamp <= 0 || !moment.unix(timestamp).isValid()) {
          throw new Error(t.t('INVALID_RESPONSE'));
        }
        if (timestamp < cutoffTimestamp) continue;
        const resources = memo.attachments ?? memo.resourceList ?? memo.resources ?? [];
        if (typeof memo.content !== 'string' || !Array.isArray(resources)) {
          throw new Error(t.t('INVALID_RESPONSE'));
        }
        if (!matchesTagFilter(memo, this.tagFilter)) continue;
        const entry = transformMemoToMarkdown({ timestamp, content: memo.content, resources }, this.format);
        const day = dailyMemosByDay[entry.date] ??= {};
        if (entry.timestamp in day) {
          throw new Error(t.tWithParams('DUPLICATE_TIMESTAMP', { date: entry.date }));
        }
        day[entry.timestamp] = entry.content;
      }

      pageToken = page.nextPageToken;
      if (!pageToken) return { dailyMemosByDay, cutoffTimestamp };
      if (seenTokens.has(pageToken) || seenTokens.size + 1 >= MAX_PAGES) {
        throw new Error(t.t('INCOMPLETE_PAGES'));
      }
      seenTokens.add(pageToken);
    }
  }
}
