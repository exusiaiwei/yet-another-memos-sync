import { MemosProfile, MemosSettings } from './types';
import { DEFAULT_SYNC_TAG, normalizeSyncTag } from './utils/syncTag';
import { isTagFilterMode, normalizeTagFilterList } from './utils/tagFilter';

interface LegacySettings {
	apiUrl?: unknown;
	apiToken?: unknown;
	apiVersion?: unknown;
	dailyMemoHeader?: unknown;
	syncDaysLimit?: unknown;
	profiles?: unknown;
	lastSyncByProfile?: unknown;
	lastSyncDate?: unknown;
}

const DEFAULT_SETTINGS: MemosSettings = {
	profiles: [],
	timelineHeader: '',

	attachmentFolderPath: 'attachments',
	createMissingDailyNotes: true,
	useCalloutFormat: false,
	useListCalloutFormat: false,
	showTimeEmoji: true,
	skipImages: false,

	enableAutoSyncOnStartup: false,
	startupSyncDelay: 5,
	skipIfSyncedToday: true,
	periodicSyncInterval: 0,

	lastSyncDate: '',
};

function generateProfileId(): string {
	return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function defaultProfile(): MemosProfile {
	return {
		id: generateProfileId(),
		name: 'Default',
		apiUrl: '',
		apiToken: '',
		dailyMemoHeader: '## 📓 Memos',
		syncDaysLimit: 30,
		syncTag: DEFAULT_SYNC_TAG,
		tagFilterMode: 'none',
		tagFilterTags: [],
		enabled: true,
	};
}

// Migrate flat profiles and discard obsolete, potentially future-dated cursors.
export function migrateSettings(raw: unknown): MemosSettings {
	const legacy = (raw && typeof raw === 'object' ? raw : {}) as LegacySettings;
	const merged: MemosSettings = { ...DEFAULT_SETTINGS, ...(legacy as object) };

	if (!Array.isArray(merged.profiles) || merged.profiles.length === 0) {
		const legacyApiUrl = typeof legacy.apiUrl === 'string' ? legacy.apiUrl : '';
		const legacyApiToken = typeof legacy.apiToken === 'string' ? legacy.apiToken : '';
		const legacyHeader = typeof legacy.dailyMemoHeader === 'string' ? legacy.dailyMemoHeader : '## 📓 Memos';
		const legacyDays = typeof legacy.syncDaysLimit === 'number' ? legacy.syncDaysLimit : 30;

		if (legacyApiUrl || legacyApiToken) {
			merged.profiles = [{
				...defaultProfile(),
				apiUrl: legacyApiUrl,
				apiToken: legacyApiToken,
				dailyMemoHeader: legacyHeader,
				syncDaysLimit: legacyDays,
				enabled: !!(legacyApiUrl && legacyApiToken),
			}];
		} else {
			merged.profiles = [];
		}
	}

	merged.showTimeEmoji = merged.showTimeEmoji !== false;
	for (const profile of merged.profiles) {
		profile.syncTag = typeof profile.syncTag === 'string'
			? normalizeSyncTag(profile.syncTag) ?? DEFAULT_SYNC_TAG
			: DEFAULT_SYNC_TAG;
		profile.tagFilterMode = isTagFilterMode(profile.tagFilterMode) ? profile.tagFilterMode : 'none';
		profile.tagFilterTags = normalizeTagFilterList(profile.tagFilterTags);
	}
	if (typeof merged.lastSyncDate !== 'string') {
		merged.lastSyncDate = '';
	}

	if (typeof merged.timelineHeader !== 'string') merged.timelineHeader = '';

	// Strip legacy top-level fields so they don't get re-saved.
	const cleaned = merged as MemosSettings & LegacySettings;
	delete cleaned.apiUrl;
	delete cleaned.apiToken;
	delete cleaned.apiVersion;
	delete cleaned.dailyMemoHeader;
	delete cleaned.syncDaysLimit;
	delete cleaned.lastSyncByProfile;

	return merged;
}
