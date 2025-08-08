import { JiraClient, JiraConfig, JiraApiInfo } from '../src/jira-client';

global.fetch = jest.fn();

describe('JiraClient', () => {
  let mockFetch: jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    mockFetch = fetch as jest.MockedFunction<typeof fetch>;
    mockFetch.mockReset();
  });

  describe('API Version Discovery', () => {
    it('should detect API version 3 for JIRA Cloud', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://mycompany.atlassian.net',
        email: 'test@example.com',
        apiToken: 'token123'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          version: '1000.0.0',
          deploymentType: 'Cloud'
        })
      } as Response);

      const client = new JiraClient(config);
      const apiInfo = await client.discoverApiVersion();

      expect(apiInfo).toEqual({
        version: '1000.0.0',
        apiVersion: 3,
        deploymentType: 'cloud'
      });
      expect(mockFetch).toHaveBeenCalledWith(
        'https://mycompany.atlassian.net/rest/api/3/serverInfo',
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-Atlassian-Token': 'nocheck',
            'Authorization': 'Basic dGVzdEBleGFtcGxlLmNvbTp0b2tlbjEyMw=='
          })
        })
      );
    });

    it('should fall back to API version 2 when version 3 fails', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://jira.company.com',
        username: 'testuser',
        password: 'testpass'
      };

      mockFetch
        .mockRejectedValueOnce(new Error('API v3 not found'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            version: '8.20.0',
            deploymentType: 'Server'
          })
        } as Response);

      const client = new JiraClient(config);
      const apiInfo = await client.discoverApiVersion();

      expect(apiInfo).toEqual({
        version: '8.20.0',
        apiVersion: 2,
        deploymentType: 'server'
      });
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should throw error when no API version can be detected', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://invalid.jira.com',
        personalAccessToken: 'pat_token'
      };

      mockFetch.mockRejectedValue(new Error('Network error'));

      const client = new JiraClient(config);
      
      await expect(client.discoverApiVersion()).rejects.toThrow(
        'Could not determine JIRA API version. Please check your JIRA URL and authentication.'
      );
    });
  });

  describe('Authentication', () => {
    it('should throw error when no authentication method is provided', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://jira.company.com'
      };

      const client = new JiraClient(config);
      
      await expect(client.discoverApiVersion()).rejects.toThrow(
        'No valid authentication method provided. Please provide either personalAccessToken, email+apiToken, or username+password.'
      );
    });

    it('should throw error when email is provided without API token', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://jira.company.com',
        email: 'test@company.com'
      };

      const client = new JiraClient(config);
      
      await expect(client.discoverApiVersion()).rejects.toThrow(
        'No valid authentication method provided. Please provide either personalAccessToken, email+apiToken, or username+password.'
      );
    });

    it('should throw error when username is provided without password', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://jira.company.com',
        username: 'testuser'
      };

      const client = new JiraClient(config);
      
      await expect(client.discoverApiVersion()).rejects.toThrow(
        'No valid authentication method provided. Please provide either personalAccessToken, email+apiToken, or username+password.'
      );
    });

    it('should use personal access token when provided', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://jira.company.com',
        personalAccessToken: 'pat_12345'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ version: '8.20.0' })
      } as Response);

      const client = new JiraClient(config);
      await client.discoverApiVersion();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer pat_12345',
            'X-Atlassian-Token': 'nocheck'
          })
        })
      );
    });

    it('should use basic auth with email and API token', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://company.atlassian.net',
        email: 'user@company.com',
        apiToken: 'api_token_123'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ version: '1000.0.0', deploymentType: 'Cloud' })
      } as Response);

      const client = new JiraClient(config);
      await client.discoverApiVersion();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Basic dXNlckBjb21wYW55LmNvbTphcGlfdG9rZW5fMTIz',
            'X-Atlassian-Token': 'nocheck'
          })
        })
      );
    });
  });

  describe('File Upload', () => {
    it('should upload file to API v3 endpoint successfully', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://company.atlassian.net',
        email: 'test@company.com',
        apiToken: 'token123'
      };

      const mockFile = new File(['test content'], 'test.md', { type: 'text/markdown' });

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ version: '1000.0.0', deploymentType: 'Cloud' })
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ([{
            id: '12345',
            filename: 'test.md'
          }])
        } as Response);

      const client = new JiraClient(config);
      const result = await client.uploadAttachment('PROJ-123', mockFile);

      expect(result).toEqual({
        success: true,
        attachmentId: '12345',
        filename: 'test.md'
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://company.atlassian.net/rest/api/3/issue/PROJ-123/attachments',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData),
          headers: expect.objectContaining({
            'X-Atlassian-Token': 'nocheck'
          })
        })
      );
    });

    it('should upload file to API v2 endpoint for server instances', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://jira.company.com',
        personalAccessToken: 'pat_token'
      };

      const mockFile = new File(['server content'], 'server-test.md', { type: 'text/markdown' });

      mockFetch
        .mockRejectedValueOnce(new Error('API v3 not found'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ version: '8.20.0' })
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ([{
            id: '67890',
            filename: 'server-test.md'
          }])
        } as Response);

      const client = new JiraClient(config);
      const result = await client.uploadAttachment('SERVER-456', mockFile);

      expect(result).toEqual({
        success: true,
        attachmentId: '67890',
        filename: 'server-test.md'
      });

      expect(mockFetch).toHaveBeenLastCalledWith(
        'https://jira.company.com/rest/api/2/issue/SERVER-456/attachments',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData),
          headers: expect.objectContaining({
            'Authorization': 'Bearer pat_token',
            'X-Atlassian-Token': 'nocheck'
          })
        })
      );
    });

    it('should handle upload errors gracefully', async () => {
      const config: JiraConfig = {
        baseUrl: 'https://company.atlassian.net',
        email: 'test@company.com',
        apiToken: 'token123'
      };

      const mockFile = new File(['error content'], 'error-test.md', { type: 'text/markdown' });

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ version: '1000.0.0', deploymentType: 'Cloud' })
        } as Response)
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          statusText: 'Not Found',
          text: async () => '{"errorMessages": ["Issue does not exist or you do not have permission to see it."]}'
        } as Response);

      const client = new JiraClient(config);
      const result = await client.uploadAttachment('INVALID-999', mockFile);

      expect(result).toEqual({
        success: false,
        error: 'Issue does not exist or you do not have permission to see it.'
      });
    });
  });
});