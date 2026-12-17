import { App, PluginSettingTab, SettingDefinitionItem } from 'obsidian';
import { MemosProfile } from '../types';
import { ProfileEditModal } from './profileEditModal';
import { ConfirmModal } from './syncModals';
import { t } from '../i18n/translationManager';
import type YetAnotherMemosSyncPlugin from '../../main';

export class YetAnotherMemosSyncSettingTab extends PluginSettingTab {
	plugin: YetAnotherMemosSyncPlugin;

	constructor(app: App, plugin: YetAnotherMemosSyncPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const settings = this.plugin.settings;
		return [
			{
				name: '',
				render: (setting) => {
					setting.descEl.setText(t.t('PROFILES_DESC'));
				},
			},
			{
				type: 'list',
				heading: t.t('PROFILES_TITLE'),
				emptyState: t.t('NO_PROFILES_HINT'),
				addItem: {
					name: t.t('ADD_PROFILE'),
					action: () => this.openProfileModal(null),
				},
				onDelete: (index) => this.confirmRemoveProfile(index),
				items: settings.profiles.map(profile => ({
					name: profile.name || 'Unnamed',
					desc: `${profile.enabled ? t.t('PROFILE_ENABLED_LABEL') : t.t('PROFILE_DISABLED_LABEL')} · ${profile.apiUrl || t.t('PROFILE_NO_URL')}`,
					searchable: false,
					action: () => this.openProfileModal(profile),
				})),
			},
			{
				type: 'group',
				heading: t.t('SYNC_CONFIG_TITLE'),
				items: [
					{
						name: t.t('ATTACHMENT_FOLDER_NAME'),
						desc: t.t('ATTACHMENT_FOLDER_DESC'),
						control: { type: 'text', key: 'attachmentFolderPath', placeholder: 'Attachments' },
					},
					{
						name: t.t('CREATE_MISSING_NOTES_NAME'),
						desc: t.t('CREATE_MISSING_NOTES_DESC'),
						control: { type: 'toggle', key: 'createMissingDailyNotes' },
					},
					{
						name: t.t('USE_CALLOUT_FORMAT_NAME'),
						desc: t.t('USE_CALLOUT_FORMAT_DESC'),
						control: { type: 'toggle', key: 'useCalloutFormat' },
					},
					{
						name: t.t('USE_LIST_CALLOUT_FORMAT_NAME'),
						desc: t.t('USE_LIST_CALLOUT_FORMAT_DESC'),
						control: { type: 'toggle', key: 'useListCalloutFormat' },
					},
					{
						name: '',
						render: (setting) => {
							setting.descEl.setText(t.t('LIST_CALLOUT_HINT'));
							setting.descEl.addClass('yet-another-memos-sync-callout-note');
						},
						visible: () => settings.useListCalloutFormat,
					},
					{
						name: t.t('SHOW_TIME_EMOJI_NAME'),
						desc: t.t('SHOW_TIME_EMOJI_DESC'),
						control: { type: 'toggle', key: 'showTimeEmoji' },
					},
					{
						name: t.t('SKIP_IMAGES_NAME'),
						desc: t.t('SKIP_IMAGES_DESC'),
						control: { type: 'toggle', key: 'skipImages' },
					},
				],
			},
			{
				type: 'group',
				heading: t.t('TIMELINE_TITLE'),
				items: [{
					name: t.t('TIMELINE_HEADER_NAME'),
					desc: t.t('TIMELINE_HEADER_DESC'),
					control: { type: 'text', key: 'timelineHeader' },
				}],
			},
			{
				type: 'group',
				heading: t.t('AUTO_SYNC_TITLE'),
				items: [
					{
						name: t.t('AUTO_SYNC_STARTUP_NAME'),
						desc: t.t('AUTO_SYNC_STARTUP_DESC'),
						control: { type: 'toggle', key: 'enableAutoSyncOnStartup' },
					},
					{
						name: t.t('STARTUP_DELAY_NAME'),
						desc: t.t('STARTUP_DELAY_DESC'),
						control: { type: 'number', key: 'startupSyncDelay' },
					},
					{
						name: t.t('SKIP_IF_SYNCED_NAME'),
						desc: t.t('SKIP_IF_SYNCED_DESC'),
						control: { type: 'toggle', key: 'skipIfSyncedToday' },
					},
					{
						name: t.t('PERIODIC_SYNC_NAME'),
						desc: t.t('PERIODIC_SYNC_DESC'),
						control: { type: 'number', key: 'periodicSyncInterval' },
					},
				],
			},
		];
	}

	getControlValue(key: string): unknown {
		const settings = this.plugin.settings;
		switch (key) {
			case 'timelineHeader': return settings.timelineHeader;
			case 'attachmentFolderPath': return settings.attachmentFolderPath;
			case 'createMissingDailyNotes': return settings.createMissingDailyNotes;
			case 'useCalloutFormat': return settings.useCalloutFormat;
			case 'useListCalloutFormat': return settings.useListCalloutFormat;
			case 'showTimeEmoji': return settings.showTimeEmoji;
			case 'skipImages': return settings.skipImages;
			case 'enableAutoSyncOnStartup': return settings.enableAutoSyncOnStartup;
			case 'startupSyncDelay': return settings.startupSyncDelay;
			case 'skipIfSyncedToday': return settings.skipIfSyncedToday;
			case 'periodicSyncInterval': return settings.periodicSyncInterval;
			default: return undefined;
		}
	}

	setControlValue(key: string, value: unknown): void | Promise<void> {
		const settings = this.plugin.settings;
		switch (key) {
			case 'timelineHeader':
				settings.timelineHeader = String(value);
				break;
			case 'attachmentFolderPath':
				settings.attachmentFolderPath = String(value);
				break;
			case 'createMissingDailyNotes':
				settings.createMissingDailyNotes = value === true;
				break;
			case 'useCalloutFormat':
				settings.useCalloutFormat = value === true;
				if (value === true) settings.useListCalloutFormat = false;
				break;
			case 'useListCalloutFormat':
				settings.useListCalloutFormat = value === true;
				if (value === true) settings.useCalloutFormat = false;
				break;
			case 'showTimeEmoji':
				settings.showTimeEmoji = value === true;
				break;
			case 'skipImages':
				settings.skipImages = value === true;
				break;
			case 'enableAutoSyncOnStartup':
				settings.enableAutoSyncOnStartup = value === true;
				break;
			case 'startupSyncDelay':
				settings.startupSyncDelay = Number(value) || 3;
				break;
			case 'skipIfSyncedToday':
				settings.skipIfSyncedToday = value === true;
				break;
			case 'periodicSyncInterval':
				settings.periodicSyncInterval = Number(value) || 0;
				break;
			default:
				return;
		}
		const needsRefresh = key === 'useCalloutFormat' || key === 'useListCalloutFormat';
		return this.plugin.saveSettings().then(() => {
			if (needsRefresh) this.update();
		});
	}

	private openProfileModal(profile: MemosProfile | null): void {
		new ProfileEditModal(this.app, this.plugin, profile, () => this.update()).open();
	}

	private confirmRemoveProfile(index: number): void {
		const profile = this.plugin.settings.profiles[index];
		if (!profile) return;
		new ConfirmModal(this.app, t.t('REMOVE_PROFILE_CONFIRM'), confirmed => {
			if (!confirmed) return;
			this.plugin.removeProfile(profile.id);
			void this.plugin.saveSettings().then(() => this.update());
		}).open();
	}
}
