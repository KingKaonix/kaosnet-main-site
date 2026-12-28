import adapter from '@sveltejs/adapter-auto'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

// Inert: agentRules is a Next.js option; SvelteKit never writes AGENTS.md.
const config = {
  agentRules: false,
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
    alias: {
      '@': 'src',
    },
    prerender: {
      entries: ['*'],
    },
  },
}

export default config
