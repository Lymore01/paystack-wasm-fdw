import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  outDir: 'dist',
  bundle: true,
  clean: true,
  platform: 'neutral',
  target: 'es2022',
  external: [
    'supabase:wrappers/http@0.1.0',
    'supabase:wrappers/utils@0.1.0',
    'supabase:wrappers/time@0.1.0',
  ],
})