import {defineConfig} from '@playwright/test';

// Runs against the production build, exactly as it would be served.
export default defineConfig({
  testDir: 'tests/e2e', timeout: 45000, expect: {timeout: 6000}, fullyParallel: true, retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : 2, forbidOnly: !!process.env.CI,
  reporter: [['list'], ['json', {outputFile: 'reports/e2e.json'}]],
  use: {baseURL: 'http://127.0.0.1:4173/', trace: 'retain-on-failure', screenshot: 'only-on-failure', actionTimeout: 8000},
  webServer: {command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173/version.json', reuseExistingServer: !process.env.CI},
  projects: [{name: 'chromium', use: {browserName: 'chromium'}}, {name: 'webkit', use: {browserName: 'webkit'}}]
});
