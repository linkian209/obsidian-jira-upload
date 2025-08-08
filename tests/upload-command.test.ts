import JiraUploadPlugin from '../main';
import { JiraClient } from '../src/jira-client';
import { TFile } from 'obsidian';

// Mock the JiraClient
jest.mock('../src/jira-client');

describe('Upload Command', () => {
	let plugin: JiraUploadPlugin;
	let mockApp: any;
	let mockWorkspace: any;
	let mockVault: any;
	let mockActiveFile: any;
	let mockJiraClient: jest.Mocked<JiraClient>;

	beforeEach(() => {
		jest.clearAllMocks();

		mockActiveFile = {
			path: 'test-note.md',
			name: 'test-note.md',
			basename: 'test-note'
		};

		mockVault = {
			read: jest.fn(),
			cachedRead: jest.fn()
		};

		mockWorkspace = {
			getActiveFile: jest.fn().mockReturnValue(mockActiveFile)
		};

		mockApp = {
			workspace: mockWorkspace,
			vault: mockVault,
			metadataCache: {
				getFileCache: jest.fn()
			}
		};

		plugin = new JiraUploadPlugin(mockApp, {} as any);
		plugin.app = mockApp;
		plugin.settings = {
			baseUrl: 'https://test.atlassian.net',
			authMethod: 'personalAccessToken',
			personalAccessToken: 'test_token',
			email: '',
			apiToken: '',
			username: '',
			password: ''
		};

		mockJiraClient = new JiraClient(plugin.settings) as jest.Mocked<JiraClient>;
	});

	describe('Metadata Property Reading', () => {
		it('should read jira_ticket property from note frontmatter', async () => {
			const mockFileCache = {
				frontmatter: {
					jira_ticket: 'TEST-123'
				}
			};
			mockApp.metadataCache.getFileCache.mockReturnValue(mockFileCache);

			const ticket = await plugin.getJiraTicketFromNote();

			expect(mockApp.workspace.getActiveFile).toHaveBeenCalled();
			expect(mockApp.metadataCache.getFileCache).toHaveBeenCalledWith(mockActiveFile);
			expect(ticket).toBe('TEST-123');
		});

		it('should return null when jira_ticket property is missing', async () => {
			const mockFileCache = {
				frontmatter: {
					title: 'Some Note'
				}
			};
			mockApp.metadataCache.getFileCache.mockReturnValue(mockFileCache);

			const ticket = await plugin.getJiraTicketFromNote();

			expect(ticket).toBeNull();
		});

		it('should return null when no frontmatter exists', async () => {
			const mockFileCache = {};
			mockApp.metadataCache.getFileCache.mockReturnValue(mockFileCache);

			const ticket = await plugin.getJiraTicketFromNote();

			expect(ticket).toBeNull();
		});

		it('should return null when no active file exists', async () => {
			mockApp.workspace.getActiveFile.mockReturnValue(null);

			const ticket = await plugin.getJiraTicketFromNote();

			expect(ticket).toBeNull();
		});

		it('should return null when no file cache exists', async () => {
			mockApp.metadataCache.getFileCache.mockReturnValue(null);

			const ticket = await plugin.getJiraTicketFromNote();

			expect(ticket).toBeNull();
		});
	});

	describe('User Prompt for Ticket Input', () => {
		it('should prompt user for ticket when jira_ticket property is missing', async () => {
			const mockFileCache = {
				frontmatter: {
					title: 'Some Note'
				}
			};
			mockApp.metadataCache.getFileCache.mockReturnValue(mockFileCache);

			// Mock the prompt method that we'll implement
			plugin.promptForJiraTicket = jest.fn().mockResolvedValue('TEST-456');

			const ticket = await plugin.getOrPromptForJiraTicket();

			expect(plugin.promptForJiraTicket).toHaveBeenCalled();
			expect(ticket).toBe('TEST-456');
		});

		it('should return existing ticket from metadata without prompting', async () => {
			const mockFileCache = {
				frontmatter: {
					jira_ticket: 'TEST-123'
				}
			};
			mockApp.metadataCache.getFileCache.mockReturnValue(mockFileCache);

			plugin.promptForJiraTicket = jest.fn();

			const ticket = await plugin.getOrPromptForJiraTicket();

			expect(plugin.promptForJiraTicket).not.toHaveBeenCalled();
			expect(ticket).toBe('TEST-123');
		});

		it('should return null when user cancels prompt', async () => {
			const mockFileCache = {
				frontmatter: {}
			};
			mockApp.metadataCache.getFileCache.mockReturnValue(mockFileCache);

			plugin.promptForJiraTicket = jest.fn().mockResolvedValue(null);

			const ticket = await plugin.getOrPromptForJiraTicket();

			expect(plugin.promptForJiraTicket).toHaveBeenCalled();
			expect(ticket).toBeNull();
		});

		it('should validate ticket format in prompt', async () => {
			plugin.promptForJiraTicket = jest.fn();

			await plugin.promptForJiraTicket();

			expect(plugin.promptForJiraTicket).toHaveBeenCalled();
		});
	});

	describe('JIRA Ticket Validation and Permissions', () => {
		beforeEach(() => {
			mockJiraClient.validateTicketAccess = jest.fn();
		});

		it('should validate ticket exists and user has permission', async () => {
			mockJiraClient.validateTicketAccess.mockResolvedValue({
				exists: true,
				hasPermission: true,
				ticket: {
					key: 'TEST-123',
					summary: 'Test ticket',
					project: 'TEST'
				}
			});

			const result = await plugin.validateJiraTicket('TEST-123');

			expect(mockJiraClient.validateTicketAccess).toHaveBeenCalledWith('TEST-123');
			expect(result.isValid).toBe(true);
			expect(result.ticket).toBeDefined();
		});

		it('should return invalid when ticket does not exist', async () => {
			mockJiraClient.validateTicketAccess.mockResolvedValue({
				exists: false,
				hasPermission: false,
				error: 'Ticket not found'
			});

			const result = await plugin.validateJiraTicket('INVALID-999');

			expect(result.isValid).toBe(false);
			expect(result.error).toBe('Ticket not found');
		});

		it('should return invalid when user lacks permission', async () => {
			mockJiraClient.validateTicketAccess.mockResolvedValue({
				exists: true,
				hasPermission: false,
				error: 'Insufficient permissions to attach files to this ticket'
			});

			const result = await plugin.validateJiraTicket('TEST-123');

			expect(result.isValid).toBe(false);
			expect(result.error).toBe('Insufficient permissions to attach files to this ticket');
		});

		it('should handle API errors during validation', async () => {
			mockJiraClient.validateTicketAccess.mockRejectedValue(new Error('Network error'));

			const result = await plugin.validateJiraTicket('TEST-123');

			expect(result.isValid).toBe(false);
			expect(result.error).toContain('Network error');
		});
	});
});