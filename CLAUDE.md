# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an Obsidian plugin for uploading notes to JIRA issues as attachments. Built on the official Obsidian sample plugin template, it's a TypeScript-based plugin that integrates with JIRA's REST API to enable seamless note sharing from Obsidian to JIRA workflows.

### Plugin Purpose
- Upload Obsidian notes directly to JIRA issues as file attachments
- Support multiple JIRA deployment types (Cloud, Server, Data Center)
- Provide secure authentication and configuration management
- Enable various export formats (Markdown, HTML, PDF)

### Target User Workflow
1. User writes notes in Obsidian
2. User invokes plugin command or ribbon action
3. Plugin prompts for JIRA issue key/ID
4. Plugin uploads note as attachment to specified JIRA issue
5. User receives confirmation of successful upload

## Development Commands

### Core Development
- `npm run dev` - Start development with watch mode (uses esbuild in watch mode)
- `npm run build` - Production build with type checking (`tsc -noEmit -skipLibCheck` + `esbuild production`)
- `npm i` - Install dependencies

### Version Management
- `npm version patch|minor|major` - Bump version and update manifest/versions files
- `npm run version` - Run version bump script manually (updates manifest.json and versions.json)

### Code Quality
- `eslint main.ts` - Run ESLint on main TypeScript file
- `eslint .` - Run ESLint on entire project (if ESLint is installed globally)

## Architecture

### Main Plugin Structure (`main.ts`)
- **MyPlugin class**: Main plugin class extending Obsidian's Plugin base class
- **MyPluginSettings interface**: Type definition for plugin settings
- **SampleModal class**: Modal dialog implementation
- **SampleSettingTab class**: Plugin settings tab implementation

### Key Plugin Features
- **Ribbon Icon**: Adds clickable icon to left sidebar
- **Commands**: Registers multiple command types (simple, editor-based, conditional)
- **Status Bar**: Adds text to bottom status bar (desktop only)
- **Settings Tab**: Configurable plugin settings
- **Event Handling**: Global DOM event listeners and intervals

### Build System
- **esbuild** (`esbuild.config.mjs`): Fast bundler configured for Obsidian
- **TypeScript**: Type checking and compilation
- **Target**: ES2018 with CommonJS format
- **External dependencies**: Obsidian API and CodeMirror modules marked as external

### File Structure
- `main.ts` - Main plugin source code
- `manifest.json` - Plugin metadata and configuration
- `styles.css` - Plugin-specific CSS (optional)
- `versions.json` - Version compatibility mapping
- `esbuild.config.mjs` - Build configuration
- `version-bump.mjs` - Automated versioning script

## Development Workflow

1. Make changes to `main.ts` or create new `.ts` files
2. Run `npm run dev` for automatic compilation and watch mode
3. Reload Obsidian to test changes
4. For production builds, run `npm run build` which includes type checking

## Plugin Installation for Testing

Copy `main.js`, `styles.css`, and `manifest.json` to your vault's `.obsidian/plugins/your-plugin-id/` folder.

## Key Dependencies

- **obsidian**: Core Obsidian API (marked as external dependency)
- **esbuild**: Fast bundler for development and production builds
- **typescript**: Type checking and development tooling
- **@typescript-eslint**: ESLint integration for TypeScript

## JIRA Integration Details

### API Endpoints
- **JIRA Cloud**: `POST /rest/api/3/issue/{issueIdOrKey}/attachments`
- **JIRA Server/Data Center**: `POST /rest/api/2/issue/{issueIdOrKey}/attachments`

### Authentication Requirements
- **JIRA Cloud**: Email + API Token (Basic Auth)
- **JIRA Server**: Personal Access Token (Bearer) or Basic Auth
- Required Headers: `X-Atlassian-Token: nocheck`
- Form Data Parameter: `file` (multipart/form-data)

### API Constraints
- Requires "Browse projects" and "Edit issues" permissions
- File size limits depend on JIRA instance configuration
- Files must be locally accessible
- Cannot modify filename or add descriptions during upload
- API tokens have expiration policies (1-365 days for Cloud)

### Plugin Architecture Considerations
- **Settings**: Store JIRA instance URL, authentication credentials
- **Commands**: Upload current note, upload selected notes, batch upload
- **Modal**: JIRA issue key input, upload progress display
- **Security**: Encrypt stored credentials, validate SSL certificates
- **File Handling**: Convert markdown to various formats before upload
- **Error Handling**: Network errors, authentication failures, permission issues

## Development Rules

### Test Driven Development (TDD)
Use Test Driven Development for all plugin functionality: 
1. Write a failing test that describes the specific behavior needed
2. Implement only the minimal code required to make that test pass
3. Refactor while maintaining green tests
4. Repeat for each new feature or bug fix

Exception: Configuration, type definitions, and basic project setup may be implemented without prior tests.

## Notes

- The plugin uses inline source maps for development debugging
- Production builds are minified and exclude source maps
- All Obsidian API modules and CodeMirror packages are external dependencies
- Plugin supports both desktop and mobile Obsidian apps (isDesktopOnly: false)
- JIRA API integration requires HTTP client implementation (fetch API)
- Consider rate limiting and retry mechanisms for API calls