import adapter from '@sveltejs/adapter-auto'
import { sveltekit } from '@sveltejs/kit/vite'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// SvelteKit 3 passes its configuration through the sveltekit() plugin;
// svelte.config.js is no longer read (kit 3 errors on its presence).
export default defineConfig({
  plugins: [
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter(),
      // Deprecated in kit 3 (subpath imports are preferred) but kept because
      // the codebase imports through `@/…`; tsconfig.json mirrors the path.
      alias: { '@': 'src' },
      prerender: { entries: ['*'] },
    }),
  ],
})
