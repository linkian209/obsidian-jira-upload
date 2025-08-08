import { App, PluginSettingTab, Setting, Plugin } from 'obsidian';

export type AuthMethod = 'personalAccessToken' | 'emailApiToken' | 'usernamePassword';

export interface JiraPluginSettings {
	baseUrl: string;
	authMethod: AuthMethod;
	personalAccessToken: string;
	email: string;
	apiToken: string;
	username: string;
	password: string;
}

export const DEFAULT_SETTINGS: JiraPluginSettings = {
	baseUrl: '',
	authMethod: 'personalAccessToken',
	personalAccessToken: '',
	email: '',
	apiToken: '',
	username: '',
	password: ''
};

export class JiraSettingTab extends PluginSettingTab {
	plugin: any; // Use any to avoid TypeScript issues with custom plugin methods
	settings: JiraPluginSettings;

	constructor(app: App, plugin: any) {
		super(app, plugin);
		this.plugin = plugin;
		this.settings = plugin.settings;
	}

	display(): void {
		this.containerEl.empty();

		this.createBaseUrlSetting();
		this.createAuthMethodSetting();
		this.createAuthFields();
		this.createTestConnectionButton();
	}

	private createBaseUrlSetting(): void {
		const Setting = this.getSettingConstructor();
		const baseUrlSetting = new Setting(this.containerEl);
		
		baseUrlSetting.setName('JIRA Base URL');
		baseUrlSetting.setDesc('The base URL of your JIRA instance (e.g., https://company.atlassian.net)');
		baseUrlSetting.addText((text: any) => {
			text.setPlaceholder('https://your-company.atlassian.net')
				.setValue(this.settings.baseUrl)
				.onChange(async (value: string) => {
					this.settings.baseUrl = value;
					await this.plugin.saveSettings();
				});
		});
	}

	private createAuthMethodSetting(): void {
		const Setting = this.getSettingConstructor();
		const authMethodSetting = new Setting(this.containerEl);
		
		authMethodSetting.setName('Authentication Method');
		authMethodSetting.setDesc('Choose how to authenticate with JIRA');
		authMethodSetting.addDropdown((dropdown: any) => {
			dropdown.addOption('personalAccessToken', 'Personal Access Token')
					.addOption('emailApiToken', 'Email + API Token')
					.addOption('usernamePassword', 'Username + Password')
					.setValue(this.settings.authMethod)
					.onChange(async (value: AuthMethod) => {
						this.settings.authMethod = value;
						await this.plugin.saveSettings();
						this.display(); // Refresh to show new auth fields
					});
		});
	}

	private createAuthFields(): void {
		switch (this.settings.authMethod) {
			case 'personalAccessToken':
				this.createPersonalAccessTokenField();
				break;
			case 'emailApiToken':
				this.createEmailApiTokenFields();
				break;
			case 'usernamePassword':
				this.createUsernamePasswordFields();
				break;
		}
	}

	private createPersonalAccessTokenField(): void {
		const Setting = this.getSettingConstructor();
		const tokenSetting = new Setting(this.containerEl);
		
		tokenSetting.setName('Personal Access Token');
		tokenSetting.setDesc('Your JIRA Personal Access Token');
		tokenSetting.addText((text: any) => {
			text.setPlaceholder('your-personal-access-token')
				.setValue(this.settings.personalAccessToken)
				.onChange(async (value: string) => {
					this.settings.personalAccessToken = value;
					await this.plugin.saveSettings();
				});
		});
	}

	private createEmailApiTokenFields(): void {
		const Setting = this.getSettingConstructor();
		
		// Email field
		const emailSetting = new Setting(this.containerEl);
		emailSetting.setName('Email');
		emailSetting.addText((text: any) => {
			text.setPlaceholder('your-email@company.com')
				.setValue(this.settings.email)
				.onChange(async (value: string) => {
					this.settings.email = value;
					await this.plugin.saveSettings();
				});
		});
		
		// API Token field
		const apiTokenSetting = new Setting(this.containerEl);
		apiTokenSetting.setName('API Token');
		apiTokenSetting.addText((text: any) => {
			text.setPlaceholder('your-api-token')
				.setValue(this.settings.apiToken)
				.onChange(async (value: string) => {
					this.settings.apiToken = value;
					await this.plugin.saveSettings();
				});
		});
	}

	private createUsernamePasswordFields(): void {
		const Setting = this.getSettingConstructor();
		
		// Username field
		const usernameSetting = new Setting(this.containerEl);
		usernameSetting.setName('Username');
		usernameSetting.addText((text: any) => {
			text.setPlaceholder('your-username')
				.setValue(this.settings.username)
				.onChange(async (value: string) => {
					this.settings.username = value;
					await this.plugin.saveSettings();
				});
		});
		
		// Password field
		const passwordSetting = new Setting(this.containerEl);
		passwordSetting.setName('Password');
		passwordSetting.addText((text: any) => {
			text.setPlaceholder('your-password')
				.setValue(this.settings.password)
				.onChange(async (value: string) => {
					this.settings.password = value;
					await this.plugin.saveSettings();
				});
		});
	}

	private createTestConnectionButton(): void {
		const Setting = this.getSettingConstructor();
		const testConnectionSetting = new Setting(this.containerEl);
		
		testConnectionSetting.setName('Test Connection');
		testConnectionSetting.setDesc('Test your JIRA connection with the current settings');
		testConnectionSetting.addButton((button: any) => {
			button.setButtonText('Test Connection');

			const isConfigValid = this.validateConfig();
			button.setDisabled(!isConfigValid);

			button.onClick(async () => {
				if (!isConfigValid) return;
				await this.testConnection(button);
			});
		});
	}

	private async testConnection(button: any): Promise<void> {
		button.setButtonText('Testing...');
		button.setDisabled(true);

		try {
			// TODO: Implement actual connection test using JiraClient
			await new Promise(resolve => setTimeout(resolve, 1000));
			button.setButtonText('✓ Connection Successful');
		} catch (error) {
			button.setButtonText('✗ Connection Failed');
		} finally {
			setTimeout(() => {
				button.setButtonText('Test Connection');
				button.setDisabled(false);
			}, 2000);
		}
	}

	private getSettingConstructor(): any {
		return Setting;
	}

	private validateConfig(): boolean {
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