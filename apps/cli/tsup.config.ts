import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: ['cjs'],
  banner: {
    js: '#!/usr/bin/env node'
  },
  clean: true,
  splitting: false,
  noExternal: [/.*/],
  sourcemap: false,
  minify: false,
  outExtension() {
    return { js: '.cjs' };
  }
});
