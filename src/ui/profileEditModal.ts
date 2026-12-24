import { App, Modal, Setting, ButtonComponent, Notice } from 'obsidian';
import { defaultProfile } from '../settings';
import { MemosProfile, TagFilterMode } from '../types';
import { DEFAULT_SYNC_TAG, normalizeSyncTag } from '../utils/syncTag';
import { isTagFilterMode, parseTagFilterInput } from '../utils/tagFilter';
import { t } from '../i18n/translationManager';
import type YetAnotherMemosSyncPlugin from '../../main';

export class ProfileEditModal extends Modal {
	private draft: MemosProfile;
	private tagFilterText: string;

	constructor(
		app: App,
		private plugin: YetAnotherMemosSyncPlugin,
		private profile: MemosProfile | null,
		private onSaved: () => void,
	) {
		super(app);
		this.draft = profile ? { ...profile, tagFilterTags: [...profile.tagFilterTags] } : defaultProfile();
		this.tagFilterText = this.draft.tagFilterTags.join(', ');
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		this.titleEl.setText(this.profile ? t.t('PROFILE_EDIT_TITLE') : t.t('PROFILE_ADD_TITLE'));

		new Setting(contentEl)
			.setName(t.t('PROFILE_NAME_LABEL'))
			.setDesc(t.t('PROFILE_NAME_DESC'))
			.addText(text => text
				.setValue(this.draft.name)
				.onChange(value => { this.draft.name = value; }));

		new Setting(contentEl)
			.setName(t.t('PROFILE_ENABLED_LABEL'))
			.addToggle(toggle => toggle
				.setValue(this.draft.enabled)
				.onChange(value => { this.draft.enabled = value; }));

		new Setting(contentEl)
			.setName(t.t('API_URL_NAME'))
			.setDesc(t.t('API_URL_DESC'))
			.addText(text => text
				.setPlaceholder('https://memos.example.com')
				.setValue(this.draft.apiUrl)
				.onChange(value => { this.draft.apiUrl = value; }));

		new Setting(contentEl)
			.setName(t.t('API_TOKEN_NAME'))
			.setDesc(t.t('API_TOKEN_DESC'))
			.addText(text => {
				text.inputEl.type = 'password';
				text.setValue(this.draft.apiToken)
					.onChange(value => { this.draft.apiToken = value; });
			});

		new Setting(contentEl)
			.setName(t.t('DAILY_HEADER_NAME'))
			.setDesc(t.t('DAILY_HEADER_DESC'))
			.addText(text => text
				.setPlaceholder('## 📓 Memos')
				.setValue(this.draft.dailyMemoHeader)
				.onChange(value => { this.draft.dailyMemoHeader = value; }));

		new Setting(contentEl)
			.setName(t.t('SYNC_TAG_NAME'))
			.setDesc(t.t('SYNC_TAG_DESC'))
			.addText(text => text
				.setPlaceholder(DEFAULT_SYNC_TAG)
				.setValue(this.draft.syncTag)
				.onChange(value => { this.draft.syncTag = value; }));

		let tagsSetting: Setting;
		new Setting(contentEl)
			.setName(t.t('TAG_FILTER_MODE_NAME'))
			.setDesc(t.t('TAG_FILTER_MODE_DESC'))
			.addDropdown(dropdown => dropdown
				.addOption('none', t.t('TAG_FILTER_MODE_NONE'))
				.addOption('include', t.t('TAG_FILTER_MODE_INCLUDE'))
				.addOption('exclude', t.t('TAG_FILTER_MODE_EXCLUDE'))
				.setValue(this.draft.tagFilterMode)
				.onChange(value => {
					const mode: TagFilterMode = isTagFilterMode(value) ? value : 'none';
					this.draft.tagFilterMode = mode;
					tagsSetting.settingEl.toggle(mode !== 'none');
				}));

		tagsSetting = new Setting(contentEl)
			.setName(t.t('TAG_FILTER_TAGS_NAME'))
			.setDesc(t.t('TAG_FILTER_TAGS_DESC'))
			.addTextArea(text => text
				.setPlaceholder('work, #dev/api')
				.setValue(this.tagFilterText)
				.onChange(value => { this.tagFilterText = value; }));
		tagsSetting.settingEl.toggle(this.draft.tagFilterMode !== 'none');

		new Setting(contentEl)
			.setName(t.t('SYNC_DAYS_LIMIT_NAME'))
			.setDesc(t.t('SYNC_DAYS_LIMIT_DESC'))
			.addText(text => text
				.setPlaceholder('30')
				.setValue(String(this.draft.syncDaysLimit))
				.onChange(value => { this.draft.syncDaysLimit = value.trim() ? Number(value) : NaN; }));

		const buttons = contentEl.createDiv({ cls: 'modal-button-container' });
		new ButtonComponent(buttons)
			.setButtonText(t.t('CONFIRM_CANCEL'))
			.onClick(() => this.close());
		new ButtonComponent(buttons)
			.setButtonText(t.t('PROFILE_SAVE'))
			.setCta()
			.onClick(async () => {
				const tag = normalizeSyncTag(this.draft.syncTag);
				if (!tag) {
					new Notice(t.t('INVALID_TAG'));
					return;
				}
				if (!Number.isSafeInteger(this.draft.syncDaysLimit) || this.draft.syncDaysLimit < 0) {
					new Notice(t.t('INVALID_DAYS'));
					return;
				}
				const parsedFilter = parseTagFilterInput(this.tagFilterText);
				if (this.draft.tagFilterMode !== 'none' && parsedFilter.invalid.length > 0) {
					new Notice(t.tWithParams('INVALID_FILTER_TAGS', { tags: parsedFilter.invalid.join(', ') }));
					return;
				}
				if (parsedFilter.invalid.length === 0) {
					this.draft.tagFilterTags = parsedFilter.tags;
				}
				this.draft.syncTag = tag;
				this.draft.apiUrl = this.draft.apiUrl.trim();
				this.draft.apiToken = this.draft.apiToken.trim();
				if (this.profile) {
					Object.assign(this.profile, this.draft);
				} else {
					Object.assign(this.plugin.addProfile(), this.draft);
				}
				await this.plugin.saveSettings();
				this.close();
				this.onSaved();
			});
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
