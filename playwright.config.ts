import { defineConfig, devices } from '@playwright/test';

const PORT = 4177;

export default defineConfig({
	testDir: 'checks',
	reporter: 'list',
	outputDir: '.tmp/playwright',
	use: { baseURL: `http://localhost:${PORT}/practice/`, reducedMotion: 'reduce' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: `node checks/server.mjs dist ${PORT}`,
		url: `http://localhost:${PORT}/practice/index.html`,
		reuseExistingServer: false
	}
});
