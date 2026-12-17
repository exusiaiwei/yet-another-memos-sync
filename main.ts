import { Plugin, Notice } from 'obsidian';
import { migrateSettings, defaultProfile } from './src/settings';
import { YetAnotherMemosSyncSettingTab } from './src/ui/settingsTab';
import { ConfirmModal, ErrorLogModal } from './src/ui/syncModals';
import { DailyNoteManager, SyncStateStore, SyncMode } from './src/services/dailyNoteManager';
import { MemosProfile, MemosSettings } from './src/types';
import { registerTimelineCommand } from './src/commands/timeline';
import { t } from './src/i18n/translationManager';

export default class YetAnotherMemosSyncPlugin extends Plugin implements SyncStateStore {
	settings: MemosSettings;
	private confirmation?: ConfirmModal;
	private syncing = false;
	private dailyNoteManager: DailyNoteManager;
	private periodicSyncIntervalId: number | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.dailyNoteManager = new DailyNoteManager(this.app, this.settings, this);

		this.addRibbonIcon('sync', t.t('SYNC_MEMOS'), () => {
			void this.runSync('smart');
		});

		this.addCommand({
			id: 'sync-memos',
			name: t.t('SYNC_MEMOS'),
			callback: () => { void this.runSync('smart'); },
		});
		this.addCommand({
			id: 'incremental-sync-memos',
			name: t.t('INCREMENTAL_SYNC_MEMOS'),
			callback: () => { void this.runSync('incremental'); },
		});
		this.addCommand({
			id: 'force-sync-memos',
			name: t.t('FORCE_SYNC_MEMOS'),
			callback: () => { void this.runSync('force'); },
		});

		registerTimelineCommand(this, () => this.settings);

		this.addSettingTab(new YetAnotherMemosSyncSettingTab(this.app, this));

		this.register(() => {
			this.dailyNoteManager.stop();
			this.confirmation?.close();
		});

		this.addCommand({
			id: 'view-sync-error-log',
			name: t.t('VIEW_ERROR_LOG'),
			callback: () => {
				void (async () => {
					const path = this.errorLogPath();
					const content = await this.app.vault.adapter.read(path).catch(() => t.t('VIEW_ERROR_LOG_EMPTY'));
					new ErrorLogModal(this.app, content).open();
				})();
			},
		});

		if (this.settings.enableAutoSyncOnStartup) {
			this.scheduleStartupSync();
		}
		this.schedulePeriodicSync();
	}

	async loadSettings(): Promise<void> {
		const raw: unknown = await this.loadData();
		this.settings = migrateSettings(raw);
		// Persist migration result so legacy fields don't linger
		await this.saveData(this.settings);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.dailyNoteManager.updateSettings(this.settings);
		this.schedulePeriodicSync();
	}

	// SyncStateStore impl
	confirmDeletions(profile: string, count: number): Promise<boolean> {
		return new Promise(resolve => {
			const message = t.tWithParams('CONFIRM_DELETIONS', { profile, count: String(count) });
			this.confirmation = new ConfirmModal(this.app, message, confirmed => {
				this.confirmation = undefined;
				resolve(confirmed);
			});
			this.confirmation.open();
		});
	}

	async markSyncedToday(): Promise<void> {
		this.settings.lastSyncDate = new Date().toDateString();
		await this.saveData(this.settings);
	}

	private errorLogPath(): string {
		const pluginId = (this.manifest && this.manifest.id) || 'yet-another-memos-sync';
		return `${this.app.vault.configDir}/plugins/${pluginId}/yams-sync-error.log`;
	}

	private async appendErrorLog(entry: string): Promise<void> {
		try {
			const path = this.errorLogPath();
			const adapter = this.app.vault.adapter;
			const existing = await adapter.read(path).catch(() => '');
			await adapter.write(path, existing + entry);
		} catch (error) {
			console.error('Failed to write YAMS error log:', error);
		}
	}

	private async runSync(mode: SyncMode): Promise<void> {
		if (this.syncing) return;
		this.syncing = true;
		const force = mode === 'force';
		try {
			new Notice(force ? t.t('FORCE_SYNC_STARTING') : t.t('SYNC_STARTING'));
			const result = await this.dailyNoteManager.syncAll(mode);
			if (!result) {
				new Notice(t.t('SYNC_CANCELLED'));
				return;
			}
			if (result.skipped) {
				new Notice(t.tWithParams('SYNC_SKIPPED', { count: String(result.skipped) }));
			} else if (!result.changed) {
				new Notice(t.t('SYNC_UNCHANGED'));
			} else {
				new Notice(force ? t.t('FORCE_SYNC_SUCCESS') : t.t('SYNC_SUCCESS'));
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			const stack = error instanceof Error && error.stack ? error.stack : '';
			console.error(`Sync (${mode}) failed:`, error);
			void this.appendErrorLog(`\n[${new Date().toISOString()}] Sync mode=${mode}\n${message}\n${stack}`);
			new Notice(`${force ? t.t('FORCE_SYNC_FAILED') : t.t('SYNC_FAILED')}: ${message}`, 10000);
		} finally {
			this.syncing = false;
		}
	}

	private scheduleStartupSync(): void {
		if (this.settings.skipIfSyncedToday && this.settings.lastSyncDate === new Date().toDateString()) {
			return;
		}
		// Using Plugin#registerInterval-friendly pattern: a one-shot timeout cleared on unload via window.setTimeout.
		const handle = window.setTimeout(() => {
			void this.runSync('incremental');
		}, this.settings.startupSyncDelay * 1000);
		this.register(() => window.clearTimeout(handle));
	}

	private schedulePeriodicSync(): void {
		// Always clear any previously scheduled interval before deciding whether to schedule
		// a new one — otherwise saveSettings would stack intervals every time the user edits.
		if (this.periodicSyncIntervalId !== null) {
			window.clearInterval(this.periodicSyncIntervalId);
			this.periodicSyncIntervalId = null;
		}
		if (this.settings.periodicSyncInterval > 0) {
			// User-disclosed opt-in: the "Periodic Sync Interval" setting defaults to 0 (off).
			// When enabled, sync runs every N minutes against the user-configured Memos servers only.
			const id = window.setInterval(
				() => { void this.runSync('incremental'); },
				this.settings.periodicSyncInterval * 60 * 1000,
			);
			this.periodicSyncIntervalId = id;
			this.registerInterval(id);
		}
	}

	addProfile(): MemosProfile {
		const profile = defaultProfile();
		profile.name = `Account ${this.settings.profiles.length + 1}`;
		this.settings.profiles.push(profile);
		return profile;
	}

	removeProfile(profileId: string): void {
		this.settings.profiles = this.settings.profiles.filter(p => p.id !== profileId);
	}
}
