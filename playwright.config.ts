import { defineConfig, devices } from '@playwright/test'

/**
 * Tests de bout en bout (non-régression). Ils pilotent la vraie app contre une
 * base Supabase locale (`supabase start`, cf. scripts/e2e-db.sh en CI).
 *
 *  - Toujours contre le build de production (`nuxt build`, servi par
 *    `node .output/server/index.mjs` sur :3100) : en dev, chaque contexte
 *    navigateur sans cache recompile des centaines de modules → trop lent, et
 *    le build est ce qui part en production.
 *  - `pnpm test:e2e` = build + tests. `pnpm test:e2e:run` = tests seuls
 *    (build déjà fait). Le serveur doit pouvoir joindre Supabase (.env).
 *
 * YouTube n'est jamais appelé : la recherche est simulée (tests/e2e/fixtures)
 * et le lecteur/les vignettes sont bloqués → tests déterministes, sans quota.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100)
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: 'tests/e2e',
  // Sans GPU (CI, headless), la scène 3D de la room est rendue en logiciel à
  // chaque image : tout y est plus lent qu'en vrai, d'où des délais larges.
  timeout: 120_000,
  expect: { timeout: 25_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    // desktop : sans WebGL (repli 2D, rapide en CI sans GPU). mobile : avec
    // WebGL (scène 3D). Les deux chemins de rendu sont donc couverts.
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, launchOptions: { args: process.env.E2E_WEBGL ? [] : ['--disable-webgl'] } }, testIgnore: /mobile\.spec/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec/ }
  ],
  webServer: {
    command: 'node .output/server/index.mjs',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { PORT: String(PORT) }
  }
})
