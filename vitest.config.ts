import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Tests unitaires : logique pure (tri de la file, quorum, couleurs, helpers
// YouTube, i18n, tokens CSS). Pas d'environnement Nuxt : les modules testés
// n'utilisent pas d'auto-imports. Les tests de bout en bout sont dans
// tests/e2e (Playwright).
export default defineConfig({
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./app', import.meta.url))
    }
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node'
  }
})
