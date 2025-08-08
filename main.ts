import { Plugin } from 'obsidian';
import { JiraPluginSettings, DEFAULT_SETTINGS, JiraSettingTab } from './src/settings';
import { JiraTicketModal } from './src/jira-ticket-modal';

export default class JiraUploadPlugin extends Plugin {
	settings: JiraPluginSettings;

	async onload() {
		await this.loadSettings();
		
		// Add settings tab
		this.addSettingTab(new JiraSettingTab(this.app, this));
		
		// Add ribbon icon for JIRA upload
		this.addRibbonIcon('upload', 'Upload to JIRA', () => {
			this.uploadToJira();
		});

		// Add command for uploading to JIRA
		this.addCommand({
			id: 'upload-to-jira',
			name: 'Upload current note to JIRA',
			callback: () => {
				this.uploadToJira();
			}
		});
	}

	onunload() {

	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	validateSettings(): boolean {
		if (!this.settings.baseUrl.trim()) {
			return false;
		}

		switch (this.settings.authMethod) {
			case 'personalAccessToken':
				return !!this.settings.personalAccessToken.trim();
			case 'emailApiToken':
				return !!this.settings.email.trim() && !!this.settings.apiToken.trim();
			case 'usernamePassword':
				return !!this.settings.username.trim() && !!this.settings.password.trim();
			default:
				return false;
		}
	}

	async getJiraTicketFromNote(): Promise<string | null> {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) {
			return null;
		}

		const fileCache = this.app.metadataCache.getFileCache(activeFile);
		if (!fileCache || !fileCache.frontmatter) {
			return null;
		}

		return fileCache.frontmatter.jira_ticket || null;
	}

	async getOrPromptForJiraTicket(): Promise<string | null> {
		const existingTicket = await this.getJiraTicketFromNote();
		if (existingTicket) {
			return existingTicket;
		}

		return await this.promptForJiraTicket();
	}

	async promptForJiraTicket(): Promise<string | null> {
		return new Promise((resolve) => {
			const modal = new JiraTicketModal(this.app, (ticket) => {
				resolve(ticket);
			});
			modal.open();
		});
	}

	private uploadToJira() {
		// TODO: Implement JIRA upload functionality
		console.log('JIRA upload functionality not yet implemented');
	}
}
