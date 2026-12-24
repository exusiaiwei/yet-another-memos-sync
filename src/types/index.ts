// Core types for Memos API (v0.22+ uses /api/v1; older `createdTs` kept for compat)
export interface Memo {
  id?: number | string;
  name?: string;
  creator?: string;
  parent?: string;
  uid?: string;
  content: string;
  tags?: string[];
  timestamp?: number;
  createdTs?: number;
  createdAt?: string;
  createTime?: string;
  attachments?: Resource[];
  resourceList?: Resource[];
  resources?: Resource[];
}

export interface Resource {
  id?: string;
  name?: string;
  filename?: string;
  type?: string;
  size?: number;
  externalLink?: string;
  uid?: string;
}

export interface DailyMemo {
  date: string;
  timestamp: string;
  content: string;
}

export type TagFilterMode = 'none' | 'include' | 'exclude';

export interface TagFilter {
  mode: TagFilterMode;
  tags: string[];
}

export interface MemosProfile {
  id: string;
  name: string;
  apiUrl: string;
  apiToken: string;
  dailyMemoHeader: string;
  syncTag: string;
  tagFilterMode: TagFilterMode;
  tagFilterTags: string[];
  syncDaysLimit: number;
  enabled: boolean;
}

export interface MemosSettings {
  // Profiles - one per memos account/instance
  profiles: MemosProfile[];

  timelineHeader: string;

  // Shared formatting settings
  attachmentFolderPath: string;
  createMissingDailyNotes: boolean;
  useCalloutFormat: boolean;
  useListCalloutFormat: boolean;
  showTimeEmoji: boolean;
  skipImages: boolean;

  // Auto sync
  enableAutoSyncOnStartup: boolean;
  startupSyncDelay: number;
  skipIfSyncedToday: boolean;
  periodicSyncInterval: number;

  lastSyncDate: string;
}

export interface ListMemosPage {
  memos: Memo[];
  nextPageToken: string;
}

export interface ListMemosOptions {
  pageSize?: number;
  pageToken?: string;
  filter?: string;
}

export interface APIClient {
  listMemos(opts?: ListMemosOptions): Promise<ListMemosPage>;
}
