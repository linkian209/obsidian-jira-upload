export interface JiraConfig {
	baseUrl: string;
	email?: string;
	apiToken?: string;
	personalAccessToken?: string;
	username?: string;
	password?: string;
}

export interface JiraApiInfo {
	version: string;
	apiVersion: number;
	deploymentType: 'cloud' | 'server' | 'datacenter';
}

export interface AttachmentUploadResult {
	success: boolean;
	attachmentId?: string;
	filename?: string;
	error?: string;
}

export class JiraClient {
	private config: JiraConfig;
	private apiInfo: JiraApiInfo | null = null;

	constructor(config: JiraConfig) {
		this.config = config;
	}

	async discoverApiVersion(): Promise<JiraApiInfo> {
		this.validateAuthConfiguration();
		
		const baseUrl = this.config.baseUrl.replace(/\/$/, '');
		
		try {
			const response = await this.makeRequest(`${baseUrl}/rest/api/3/serverInfo`);
			if (response.ok) {
				const serverInfo = await response.json();
				this.apiInfo = {
					version: serverInfo.version,
					apiVersion: 3,
					deploymentType: serverInfo.deploymentType === 'Cloud' ? 'cloud' : 
									serverInfo.deploymentType === 'Server' ? 'server' : 'datacenter'
				};
				return this.apiInfo;
			}
		} catch (error) {
		}

		try {
			const response = await this.makeRequest(`${baseUrl}/rest/api/2/serverInfo`);
			if (response.ok) {
				const serverInfo = await response.json();
				this.apiInfo = {
					version: serverInfo.version,
					apiVersion: 2,
					deploymentType: this.determineDeploymentType(serverInfo)
				};
				return this.apiInfo;
			}
		} catch (error) {
		}

		try {
			const response = await this.makeRequest(`${baseUrl}/rest/api/latest/serverInfo`);
			if (response.ok) {
				const serverInfo = await response.json();
				this.apiInfo = {
					version: serverInfo.version,
					apiVersion: 2,
					deploymentType: this.determineDeploymentType(serverInfo)
				};
				return this.apiInfo;
			}
		} catch (error) {
		}

		throw new Error('Could not determine JIRA API version. Please check your JIRA URL and authentication.');
	}

	private determineDeploymentType(serverInfo: any): 'cloud' | 'server' | 'datacenter' {
		if (this.config.baseUrl.includes('atlassian.net')) {
			return 'cloud';
		}
		if (serverInfo.deploymentType) {
			return serverInfo.deploymentType.toLowerCase() === 'server' ? 'server' : 'datacenter';
		}
		return 'server';
	}

	private async makeRequest(url: string, options?: RequestInit): Promise<Response> {
		const headers = this.getAuthHeaders();
		
		const requestOptions: RequestInit = {
			...options,
			headers: {
				...headers,
				...options?.headers
			}
		};

		return fetch(url, requestOptions);
	}

	async uploadAttachment(issueKey: string, file: File): Promise<AttachmentUploadResult> {
		try {
			if (!this.apiInfo) {
				await this.discoverApiVersion();
			}

			const baseUrl = this.config.baseUrl.replace(/\/$/, '');
			const apiVersion = this.apiInfo!.apiVersion;
			const url = `${baseUrl}/rest/api/${apiVersion}/issue/${issueKey}/attachments`;

			const formData = new FormData();
			formData.append('file', file);

			const response = await this.makeRequest(url, {
				method: 'POST',
				body: formData
			});

			if (response.ok) {
				const result = await response.json();
				
				if (Array.isArray(result) && result.length > 0) {
					return {
						success: true,
						attachmentId: result[0].id,
						filename: result[0].filename
					};
				}

				return {
					success: true,
					attachmentId: result.id,
					filename: result.filename
				};
			} else {
				const errorText = await response.text();
				let errorMessage: string;

				try {
					const errorJson = JSON.parse(errorText);
					if (errorJson.errorMessages?.length > 0) {
						errorMessage = errorJson.errorMessages.join(', ');
					} else if (errorJson.errors) {
						errorMessage = Object.values(errorJson.errors).join(', ');
					} else {
						errorMessage = `HTTP ${response.status}: ${response.statusText}`;
					}
				} catch {
					errorMessage = `HTTP ${response.status}: ${response.statusText}`;
				}

				return {
					success: false,
					error: errorMessage
				};
			}
		} catch (error) {
			return {
				success: false,
				error: error instanceof Error ? error.message : 'Unknown error occurred'
			};
		}
	}

	private getAuthHeaders(): Record<string, string> {
		const headers: Record<string, string> = {
			'X-Atlassian-Token': 'nocheck'
		};

		if (this.config.personalAccessToken) {
			headers['Authorization'] = `Bearer ${this.config.personalAccessToken}`;
		} else if (this.config.email && this.config.apiToken) {
			const credentials = btoa(`${this.config.email}:${this.config.apiToken}`);
			headers['Authorization'] = `Basic ${credentials}`;
		} else if (this.config.username && this.config.password) {
			const credentials = btoa(`${this.config.username}:${this.config.password}`);
			headers['Authorization'] = `Basic ${credentials}`;
		}

		return headers;
	}

	private validateAuthConfiguration(): void {
		const hasPersonalAccessToken = !!this.config.personalAccessToken;
		const hasEmailAndApiToken = !!(this.config.email && this.config.apiToken);
		const hasUsernameAndPassword = !!(this.config.username && this.config.password);

		if (!hasPersonalAccessToken && !hasEmailAndApiToken && !hasUsernameAndPassword) {
			throw new Error('No valid authentication method provided. Please provide either personalAccessToken, email+apiToken, or username+password.');
		}
	}

	async testConnection(): Promise<boolean> {
		try {
			if (!this.apiInfo) {
				await this.discoverApiVersion();
			}
			return true;
		} catch (error) {
			return false;
		}
	}

	async validateIssueExists(issueKey: string): Promise<boolean> {
		try {
			if (!this.apiInfo) {
				await this.discoverApiVersion();
			}

			const baseUrl = this.config.baseUrl.replace(/\/$/, '');
			const apiVersion = this.apiInfo!.apiVersion;
			const url = `${baseUrl}/rest/api/${apiVersion}/issue/${issueKey}`;

			const response = await this.makeRequest(url);
			return response.ok;
		} catch (error) {
			return false;
		}
	}

	getApiInfo(): JiraApiInfo | null {
		return this.apiInfo;
	}
}