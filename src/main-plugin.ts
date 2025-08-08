import { JiraPluginSettings, DEFAULT_SETTINGS, JiraSettingTab } from './settings';

export class JiraPlugin {
	settings: JiraPluginSettings = DEFAULT_SETTINGS;
	app: any;
	loadData: () => Promise<any>;
	saveData: (data: any) => Promise<void>;
	addSettingTab: (tab: any) => void;
	addRibbonIcon: (icon: string, title: string, callback: () => void) => any;
	addCommand: (command: any) => void;

	constructor() {
		// These will be set by the test or by Obsidian
	}

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new JiraSettingTab(this.app, this));
		
		// Add ribbon icon
		this.addRibbonIcon('upload', 'Upload to JIRA', () => {
			// TODO: Implement upload functionality
		});

		// Add command
		this.addCommand({
			id: 'upload-to-jira',
			name: 'Upload current note to JIRA',
			callback: () => {
				// TODO: Implement upload functionality
			}
		});
	}

	async loadSettings() {
		const loadedData = await this.loadData();
		this.settings = Object.assign({}, DEFAULT_SETTINGS, loadedData);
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
}