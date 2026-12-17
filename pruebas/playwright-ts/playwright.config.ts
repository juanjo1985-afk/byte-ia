import { defineConfig, devices } from '@playwright/test';

// Sirve dist-publico/ (lo que se publica), reconstruido antes de arrancar.
// Los viewports iPad/iPhone se emulan con Chromium (viewport, tactil y UA del
// dispositivo): en este entorno WebKit no arranca por falta de libgstreamer
// del sistema y apt no responde. Limite registrado en el README.
// BASE_URL permite apuntar a otro servidor ya levantado.
const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: Number(process.env.QA_WORKERS || 3),
  timeout: 60 * 60 * 1000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'artifacts/report' }],
    ['json', { outputFile: 'artifacts/matriz-resultados.json' }],
  ],
  outputDir: 'artifacts/test-results',
  use: {
    baseURL: BASE_URL,
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  webServer: process.env.BASE_URL ? undefined : {
    command: 'python3 ../../herramientas/construir_dist.py && python3 -m http.server 4173 --bind 127.0.0.1 --directory ../../dist-publico',
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop-fhd', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } } },
    { name: 'desktop-laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'tablet-ipad-pro', use: { ...devices['iPad Pro 11'], browserName: 'chromium', viewport: { width: 1024, height: 1366 } } },
    { name: 'tablet-ipad-mini', use: { ...devices['iPad Mini'], browserName: 'chromium', viewport: { width: 768, height: 1024 } } },
    { name: 'mobile-iphone-15', use: { ...devices['iPhone 15'], browserName: 'chromium', viewport: { width: 390, height: 844 } } },
    { name: 'mobile-pixel-7', use: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } },
  ],
});
