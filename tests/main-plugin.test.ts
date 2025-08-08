import { JiraPlugin } from '../src/main-plugin';
import { JiraPluginSettings, DEFAULT_SETTINGS } from '../src/settings';

// Mock Obsidian classes
const mockApp = {};

const mockLoadData = jest.fn();
const mockSaveData = jest.fn();
const mockAddSettingTab = jest.fn();
const mockAddRibbonIcon = jest.fn();
const mockAddCommand = jest.fn();

// Create mock plugin base class
class MockPlugin {
	app = mockApp;
	loadData = mockLoadData;
	saveData = mockSaveData;
	addSettingTab = mockAddSettingTab;
	addRibbonIcon = mockAddRibbonIcon;
	addCommand = mockAddCommand;
}

// Mock the settings tab
jest.mock('../src/settings', () => ({
	JiraPluginSettings: {},
	DEFAULT_SETTINGS: {
		baseUrl: '',
		authMethod: 'personalAccessToken',
		personalAccessToken: '',
		email: '',
		apiToken: '',
		username: '',
		password: ''
	},
	JiraSettingTab: jest.fn()
}));

describe('JiraPlugin', () => {
	let plugin: JiraPlugin;

	beforeEach(() => {
		jest.clearAllMocks();
		mockLoadData.mockResolvedValue({});
		
		// Create plugin instance and set up prototype
		plugin = Object.create(MockPlugin.prototype);
		Object.assign(plugin, new MockPlugin());
		Object.setPrototypeOf(plugin, JiraPlugin.prototype);
		
		// Initialize plugin properties that would normally be set by Obsidian
		(plugin as any).app = mockApp;
		(plugin as any).loadData = mockLoadData;
		(plugin as any).saveData = mockSaveData;
		(plugin as any).addSettingTab = mockAddSettingTab;
		(plugin as any).addRibbonIcon = mockAddRibbonIcon;
		(plugin as any).addCommand = mockAddCommand;
	});

	describe('Settings Integration', () => {
		it('should load settings with defaults on plugin load', async () => {
			mockLoadData.mockResolvedValue({ baseUrl: 'https://test.atlassian.net' });

			await plugin.onload();

			expect(mockLoadData).toHaveBeenCalled();
			expect(plugin.settings).toEqual({
				...DEFAULT_SETTINGS,
				baseUrl: 'https://test.atlassian.net'
			});
		});

		it('should use default settings when no saved data exists', async () => {
			mockLoadData.mockResolvedValue(null);

			await plugin.onload();

			expect(plugin.settings).toEqual(DEFAULT_SETTINGS);
		});

		it('should save settings when saveSettings is called', async () => {
			plugin.settings = {
				...DEFAULT_SETTINGS,
				baseUrl: 'https://updated.atlassian.net',
				personalAccessToken: 'new-token'
			};

			await plugin.saveSettings();

			expect(mockSaveData).toHaveBeenCalledWith({
				...DEFAULT_SETTINGS,
				baseUrl: 'https://updated.atlassian.net',
				personalAccessToken: 'new-token'
			});
		});
	});

	describe('Settings Tab Registration', () => {
		it('should register JIRA settings tab on load', async () => {
			await plugin.onload();

			expect(mockAddSettingTab).toHaveBeenCalledTimes(1);
			const settingTabArg = mockAddSettingTab.mock.calls[0][0];
			expect(settingTabArg).toBeDefined();
			// Check that it's an instance of the mocked JiraSettingTab
			expect(typeof settingTabArg).toBe('object');
		});
	});

	describe('Plugin UI Integration', () => {
		it('should add JIRA ribbon icon on load', async () => {
			await plugin.onload();

			expect(mockAddRibbonIcon).toHaveBeenCalledWith(
				'upload',
				'Upload to JIRA',
				expect.any(Function)
			);
		});

		it('should register upload command on load', async () => {
			await plugin.onload();

			expect(mockAddCommand).toHaveBeenCalledWith({
				id: 'upload-to-jira',
				name: 'Upload current note to JIRA',
				callback: expect.any(Function)
			});
		});
	});

	describe('Settings Validation', () => {
		it('should validate settings before allowing upload', () => {
			plugin.settings = {
				...DEFAULT_SETTINGS,
				baseUrl: '',
				personalAccessToken: ''
			};

			const isValid = plugin.validateSettings();

			expect(isValid).toBe(false);
		});

		it('should validate settings as valid when properly configured', () => {
			plugin.settings = {
				...DEFAULT_SETTINGS,
				baseUrl: 'https://test.atlassian.net',
				personalAccessToken: 'valid-token'
			};

			const isValid = plugin.validateSettings();

			expect(isValid).toBe(true);
		});
	});
});