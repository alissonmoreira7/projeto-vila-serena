import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/unit/setup.ts'],
    reporters: ['verbose'],
    coverage: { provider: 'v8', include: ['src/lib/store.ts'], reporter: ['text', 'html'], reportsDirectory: 'qa/evidencias/cobertura' },
  },
})
