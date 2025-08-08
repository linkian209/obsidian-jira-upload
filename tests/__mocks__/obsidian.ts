export class PluginSettingTab {
	containerEl: any = {
		empty: jest.fn(),
		createEl: jest.fn()
	};
	constructor(public app: any, public plugin: any) {}
}

// Create a global mock that tests can access
const mockSettingInstance = {
	setName: jest.fn().mockReturnThis(),
	setDesc: jest.fn().mockReturnThis(),
	addText: jest.fn().mockReturnThis(),
	addDropdown: jest.fn().mockReturnThis(),
	addButton: jest.fn().mockReturnThis()
};

export const Setting = jest.fn().mockImplementation(() => mockSettingInstance);

// Export the mock instance so tests can access it
(global as any).__mockSetting = mockSettingInstance;

export class App {}
export class Plugin {}
export class Modal {
	constructor(public app: any) {}
	onOpen() {}
	onClose() {}
}
export class Notice {
	constructor(public message: string) {}
}
export class TFile {
	constructor(public path: string) {}
	name: string = '';
	basename: string = '';
}