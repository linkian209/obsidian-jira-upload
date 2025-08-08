import { Modal, App, Setting } from 'obsidian';

export class JiraTicketModal extends Modal {
	private ticketInput: string = '';
	private onSubmit: (ticket: string | null) => void;

	constructor(app: App, onSubmit: (ticket: string | null) => void) {
		super(app);
		this.onSubmit = onSubmit;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.empty();

		contentEl.createEl('h2', { text: 'Enter JIRA Ticket' });

		new Setting(contentEl)
			.setName('JIRA Ticket Key')
			.setDesc('Enter the JIRA ticket key (e.g., TEST-123)')
			.addText(text => {
				text.setPlaceholder('TEST-123')
					.setValue(this.ticketInput)
					.onChange(value => {
						this.ticketInput = value;
					});
				
				// Focus the input
				text.inputEl.focus();
			});

		new Setting(contentEl)
			.addButton(btn => {
				btn.setButtonText('Cancel')
					.onClick(() => {
						this.onSubmit(null);
						this.close();
					});
			})
			.addButton(btn => {
				btn.setButtonText('Upload')
					.setCta()
					.onClick(() => {
						if (this.validateTicketFormat(this.ticketInput)) {
							this.onSubmit(this.ticketInput);
							this.close();
						}
					});
			});
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}

	private validateTicketFormat(ticket: string): boolean {
		// Basic JIRA ticket format validation (PROJECT-123)
		const ticketPattern = /^[A-Z]+[A-Z0-9]*-[0-9]+$/;
		return ticketPattern.test(ticket.trim());
	}
}