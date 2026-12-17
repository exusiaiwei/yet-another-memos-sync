import { App, Modal, ButtonComponent } from 'obsidian';
import { t } from '../i18n/translationManager';

export class ConfirmModal extends Modal {
	private confirmed = false;
	constructor(app: App, private message: string, private onResult: (confirmed: boolean) => void) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.createEl('p', { text: this.message });
		const buttons = this.contentEl.createDiv({ cls: 'modal-button-container' });
		new ButtonComponent(buttons)
			.setButtonText(t.t('CONFIRM_CANCEL'))
			.onClick(() => this.close());
		new ButtonComponent(buttons)
			.setButtonText(t.t('CONFIRM_OK'))
			.setDestructive()
			.onClick(() => {
				this.confirmed = true;
				this.close();
			});
	}

	onClose(): void {
		this.contentEl.empty();
		this.onResult(this.confirmed);
	}
}

export class ErrorLogModal extends Modal {
	constructor(app: App, private content: string) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText(t.t('VIEW_ERROR_LOG'));
		const pre = this.contentEl.createEl('pre', { cls: 'yams-error-log' });
		pre.setText(this.content);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
