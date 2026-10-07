import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: ['esm'],
  banner: {
    js: '#!/usr/bin/env node'
  },
  clean: true,
  splitting: false,
  sourcemap: false,
  minify: false,
  outExtension() {
    return { js: '.js' };
  }
});
