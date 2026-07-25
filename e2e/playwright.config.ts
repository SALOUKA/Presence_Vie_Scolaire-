import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run start:dev',
      cwd: '../backend',
      url: 'http://localhost:3000/api',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npx ng serve --port 4200',
      cwd: '../frontend',
      url: 'http://localhost:4200',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'npx ng serve --port 4201',
      cwd: '../parent',
      url: 'http://localhost:4201',
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
