import { App, TFile, moment } from 'obsidian';
import { appHasDailyNotesPluginLoaded, getDailyNote, createDailyNote, getAllDailyNotes, getDateFromFile } from 'obsidian-daily-notes-interface';
import { MemosAPIClient } from '../api/memosClient';
import { SimpleMemosPaginator } from '../api/memosPaginator';
import { DailyNoteModifier, SyncMode, SyncSectionError } from '../utils/dailyNoteModifier';
import { headingTitle } from '../utils/markdownSections';
import { t } from '../i18n/translationManager';
import { MemosProfile, MemosSettings } from '../types';

export type { SyncMode };

export interface SyncStateStore {
  confirmDeletions(profile: string, count: number): Promise<boolean>;
  markSyncedToday(): Promise<void>;
}

interface PendingDay {
  date: string;
  file?: TFile;
  records: Record<string, string>;
  deletions: string[];
}

interface SyncResult {
  changed: number;
  skipped: number;
}

export class DailyNoteManager {
  private stopped = false;

  constructor(
    private app: App,
    private settings: MemosSettings,
    private state: SyncStateStore,
  ) {}

  updateSettings(settings: MemosSettings): void {
    this.settings = settings;
  }

  stop(): void {
    this.stopped = true;
  }

  async syncAll(mode: SyncMode): Promise<SyncResult | null> {
    const settings = { ...this.settings };
    const profiles = settings.profiles.filter(p => p.enabled).map(p => ({ ...p }));
    if (!profiles.length || profiles.some(p => !p.apiUrl.trim() || !p.apiToken.trim())) {
      throw new Error(t.t('PROFILE_REQUIRED'));
    }
    const headings = new Set<string>();
    for (const profile of profiles) {
      const title = headingTitle(profile.dailyMemoHeader);
      if (settings.timelineHeader.trim() && title === headingTitle(settings.timelineHeader)) {
        throw new Error(t.t('TIMELINE_CONFLICT'));
      }
      const level = profile.dailyMemoHeader.trim().match(/^(#{1,6})\s/)?.[1].length ?? 1;
      const key = `${level}:${title}`;
      if (!title || /[\r\n]/.test(profile.dailyMemoHeader) || headings.has(key)) {
        throw new Error(t.t('PROFILE_HEADER_ERROR'));
      }
      headings.add(key);
      if (!Number.isSafeInteger(profile.syncDaysLimit) || profile.syncDaysLimit < 0) {
        throw new Error(t.t('INVALID_DAYS'));
      }
    }
    if (!appHasDailyNotesPluginLoaded()) throw new Error(t.t('SYNC_DAILY_NOTES'));
    const result = { changed: 0, skipped: 0 };
    for (const profile of profiles) {
      if (this.stopped) return null;
      try {
        if (!await this.syncProfile(profile, settings, mode, result)) return null;
      } catch (error) {
        const message = error instanceof SyncSectionError
          ? t.tWithParams('SECTION_ERROR', { date: error.message, header: profile.dailyMemoHeader })
          : error instanceof Error ? error.message : String(error);
        throw new Error(`${profile.name} — ${message}`);
      }
    }
    if (this.stopped) return null;
    if (!result.skipped) await this.state.markSyncedToday();
    return result;
  }

  private async syncProfile(profile: MemosProfile, settings: MemosSettings, mode: SyncMode, result: SyncResult): Promise<boolean> {
    const client = new MemosAPIClient(profile.apiUrl, profile.apiToken);
    const paginator = new SimpleMemosPaginator(client, {
      useCalloutFormat: settings.useCalloutFormat,
      useListCalloutFormat: settings.useListCalloutFormat,
      showTimeEmoji: settings.showTimeEmoji,
      skipImages: settings.skipImages,
      syncTag: profile.syncTag,
    }, profile.syncDaysLimit, {
      mode: profile.tagFilterMode,
      tags: profile.tagFilterTags,
    });
    const { dailyMemosByDay, cutoffTimestamp } = await paginator.collect();
    if (this.stopped) return false;

    const notes = getAllDailyNotes();
    if (mode === 'force') {
      // Only a deliberate cleanup needs to inspect days absent from the response.
      for (const file of Object.values(notes)) {
        if (file.extension !== 'md') continue;
        const day = getDateFromFile(file, 'day');
        if (day && day.unix() >= cutoffTimestamp) dailyMemosByDay[day.format('YYYY-MM-DD')] ??= {};
      }
    }

    const modifier = new DailyNoteModifier(profile.dailyMemoHeader);
    const pending: PendingDay[] = [];
    let count = 0;
    for (const [date, records] of Object.entries(dailyMemosByDay)) {
      if (this.stopped) return false;
      const file = getDailyNote(moment(date), notes);
      if (!file) {
        if (!Object.keys(records).length) continue;
        if (settings.createMissingDailyNotes) pending.push({ date, records, deletions: [] });
        else result.skipped++;
        continue;
      }
      if (!(file instanceof TFile) || file.extension !== 'md') throw new Error(t.t('SYNC_DAILY_NOTES'));
      const original = await this.app.vault.cachedRead(file);
      const plan = modifier.plan(original, date, records, mode);
      if (original === plan.content) continue;
      pending.push({ file, date, records, deletions: plan.deletions });
      count += plan.deletions.length;
    }
    if (this.stopped || (count && !await this.state.confirmDeletions(profile.name, count))) return false;

    for (const day of pending) {
      if (this.stopped) return false;
      const file = day.file ?? await createDailyNote(moment(day.date));
      if (!(file instanceof TFile)) throw new Error(t.t('SYNC_DAILY_NOTES'));
      if (this.stopped) return false;
      await this.app.vault.process(file, current => {
        // Recompute from the live note so edits made since the preview survive.
        const plan = modifier.plan(current, day.date, day.records, mode);
        if (plan.deletions.length !== day.deletions.length ||
            plan.deletions.some((entry, i) => entry !== day.deletions[i])) {
          throw new Error(t.t('DELETIONS_CHANGED'));
        }
        return plan.content;
      });
      result.changed++;
    }
    return true;
  }
}
