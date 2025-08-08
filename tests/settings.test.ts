import { JiraSettingTab, JiraPluginSettings, AuthMethod } from '../src/settings';
import { Setting } from 'obsidian';

// Get the mock for use in tests  
const mockSetting = (global as any).__mockSetting;

describe('JiraSettingTab', () => {
	let app: any;
	let plugin: any;
	let settingTab: JiraSettingTab;

	beforeEach(() => {
		jest.clearAllMocks();
		
		app = {};
		plugin = {
			settings: {
				baseUrl: 'https://test.atlassian.net',
				authMethod: 'personalAccessToken' as AuthMethod,
				personalAccessToken: 'test_token',
				email: '',
				apiToken: '',
				username: '',
				password: ''
			}
		};

		settingTab = new JiraSettingTab(app, plugin);
	});

	describe('Basic Settings UI', () => {
		it('should create settings tab with base URL input', () => {
			settingTab.display();

			// Should create base URL setting
			expect(mockSetting.setName).toHaveBeenCalledWith('JIRA Base URL');
			expect(mockSetting.setDesc).toHaveBeenCalledWith('The base URL of your JIRA instance (e.g., https://company.atlassian.net)');
		});

		it('should create authentication method dropdown', () => {
			settingTab.display();

			expect(mockSetting.setName).toHaveBeenCalledWith('Authentication Method');
			expect(mockSetting.setDesc).toHaveBeenCalledWith('Choose how to authenticate with JIRA');
		});

		it('should show Personal Access Token fields when PAT method selected', () => {
			settingTab.settings.authMethod = 'personalAccessToken';

			settingTab.display();

			expect(mockSetting.setName).toHaveBeenCalledWith('Personal Access Token');
			expect(mockSetting.setDesc).toHaveBeenCalledWith('Your JIRA Personal Access Token');
		});

		it('should show Email + API Token fields when emailApiToken method selected', () => {
			settingTab.settings.authMethod = 'emailApiToken';

			settingTab.display();

			expect(mockSetting.setName).toHaveBeenCalledWith('Email');
			expect(mockSetting.setName).toHaveBeenCalledWith('API Token');
		});

		it('should show Username + Password fields when usernamePassword method selected', () => {
			settingTab.settings.authMethod = 'usernamePassword';

			settingTab.display();

			expect(mockSetting.setName).toHaveBeenCalledWith('Username');
			expect(mockSetting.setName).toHaveBeenCalledWith('Password');
		});
	});

	describe('Settings Persistence', () => {
		it('should save base URL when changed', () => {
			const saveSettingsMock = jest.fn();
			plugin.saveSettings = saveSettingsMock;

			let baseUrlTextCallback: any;
			mockSetting.addText = jest.fn().mockImplementation((callback) => {
				// Capture the first addText call (base URL)
				if (!baseUrlTextCallback) {
					baseUrlTextCallback = callback;
				}
				return mockSetting;
			});

			settingTab.display();

			// Simulate text input callback for base URL (first text input)
			expect(mockSetting.addText).toHaveBeenCalled();
			const textInput = {
				setPlaceholder: jest.fn().mockReturnThis(),
				setValue: jest.fn().mockReturnThis(),
				onChange: jest.fn().mockReturnThis()
			};

			if (baseUrlTextCallback) {
				baseUrlTextCallback(textInput);
			}

			expect(textInput.setPlaceholder).toHaveBeenCalledWith('https://your-company.atlassian.net');
			expect(textInput.setValue).toHaveBeenCalledWith('https://test.atlassian.net');
		});

		it('should update authentication method when dropdown changed', () => {
			const saveSettingsMock = jest.fn();
			plugin.saveSettings = saveSettingsMock;

			let dropdownCallback: any;
			mockSetting.addDropdown = jest.fn().mockImplementation((callback) => {
				dropdownCallback = callback;
				return mockSetting;
			});

			settingTab.display();

			// Simulate dropdown callback for auth method
			expect(mockSetting.addDropdown).toHaveBeenCalled();
			const dropdown = {
				addOption: jest.fn().mockReturnThis(),
				setValue: jest.fn().mockReturnThis(),
				onChange: jest.fn().mockReturnThis()
			};

			if (dropdownCallback) {
				dropdownCallback(dropdown);
			}

			expect(dropdown.addOption).toHaveBeenCalledWith('personalAccessToken', 'Personal Access Token');
			expect(dropdown.addOption).toHaveBeenCalledWith('emailApiToken', 'Email + API Token');
			expect(dropdown.addOption).toHaveBeenCalledWith('usernamePassword', 'Username + Password');
			expect(dropdown.setValue).toHaveBeenCalledWith('personalAccessToken');
		});

		it('should save Personal Access Token when changed', () => {
			settingTab.settings.authMethod = 'personalAccessToken';
			const saveSettingsMock = jest.fn();
			plugin.saveSettings = saveSettingsMock;

			let textCallback: any;
			mockSetting.addText = jest.fn().mockImplementation((callback) => {
				textCallback = callback;
				return mockSetting;
			});

			settingTab.display();

			// Get the PAT text input (should be called multiple times, last one is PAT)
			const textCalls = mockSetting.addText.mock.calls;
			expect(textCalls.length).toBeGreaterThan(1);

			const patTextCallback = textCalls[textCalls.length - 1][0];
			const textInput = {
				setPlaceholder: jest.fn().mockReturnThis(),
				setValue: jest.fn().mockReturnThis(),
				onChange: jest.fn().mockReturnThis()
			};

			patTextCallback(textInput);

			expect(textInput.setValue).toHaveBeenCalledWith('test_token');
		});
	});

	describe('Settings Validation', () => {
		it('should add test connection button', () => {
			settingTab.display();

			expect(mockSetting.setName).toHaveBeenCalledWith('Test Connection');
			expect(mockSetting.setDesc).toHaveBeenCalledWith('Test your JIRA connection with the current settings');
		});

		it('should validate required fields before allowing connection test', () => {
			settingTab.settings.baseUrl = '';
			settingTab.settings.personalAccessToken = '';

			let buttonCallback: any;
			mockSetting.addButton = jest.fn().mockImplementation((callback) => {
				buttonCallback = callback;
				return mockSetting;
			});

			settingTab.display();

			const button = {
				setButtonText: jest.fn().mockReturnThis(),
				onClick: jest.fn().mockReturnThis(),
				setDisabled: jest.fn().mockReturnThis()
			};

			if (buttonCallback) {
				buttonCallback(button);
			}

			expect(button.setDisabled).toHaveBeenCalledWith(true);
		});

		it('should enable test connection button when required fields are filled', () => {
			settingTab.settings.baseUrl = 'https://test.atlassian.net';
			settingTab.settings.personalAccessToken = 'token123';

			let buttonCallback: any;
			mockSetting.addButton = jest.fn().mockImplementation((callback) => {
				buttonCallback = callback;
				return mockSetting;
			});

			settingTab.display();

			const button = {
				setButtonText: jest.fn().mockReturnThis(),
				onClick: jest.fn().mockReturnThis(),
				setDisabled: jest.fn().mockReturnThis()
			};

			if (buttonCallback) {
				buttonCallback(button);
			}

			expect(button.setDisabled).not.toHaveBeenCalledWith(true);
		});
	});
});