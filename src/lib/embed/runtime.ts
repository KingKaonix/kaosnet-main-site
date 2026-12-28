// Embed runtime scaffold: mount modes, lifecycle, and the widget API surface.
// Pure TypeScript. The only browser access is a guarded window check, so the
// module stays safe to import on the server and in tests.

export type EmbedMountMode = 'script-tag' | 'iframe' | 'shadow-dom'

export const EMBED_MOUNT_MODES: readonly EmbedMountMode[] = ['script-tag', 'iframe', 'shadow-dom']

export function isEmbedMountMode(value: string): value is EmbedMountMode {
  return EMBED_MOUNT_MODES.some((mode) => mode === value)
}

export type EmbedTheme = 'light' | 'dark'

export type EmbedConfig = {
  orgId: string
  pluginId: string
  mount: EmbedMountMode
  theme?: EmbedTheme
}

export type EmbedState = 'mounted' | 'open' | 'closed' | 'destroyed'

export type EmbedApi = {
  open(): void
  close(): void
  setTheme(theme: EmbedTheme): void
  destroy(): void
}

export type EmbedHandle = EmbedApi & {
  readonly state: EmbedState
  readonly config: EmbedConfig
}

// Minimal structural view of the host element; nothing more is assumed.
export type EmbedContainer = {
  attachShadow?(init: { mode: 'open' }): object
}

function validateConfig(config: EmbedConfig): void {
  if (typeof config.orgId !== 'string' || config.orgId.trim().length === 0) {
    throw new TypeError('embed config requires a non-empty orgId')
  }
  if (typeof config.pluginId !== 'string' || config.pluginId.trim().length === 0) {
    throw new TypeError('embed config requires a non-empty pluginId')
  }
  if (!isEmbedMountMode(config.mount)) {
    throw new TypeError('embed config requires a known mount mode')
  }
}

export function init(container: EmbedContainer, config: EmbedConfig): EmbedHandle {
  validateConfig(config)

  // Isolated mounts need a browser; the guarded check keeps server imports safe.
  if (config.mount !== 'script-tag' && typeof window === 'undefined') {
    throw new Error(`embed mount mode '${config.mount}' needs a browser`)
  }
  if (config.mount === 'shadow-dom' && typeof container.attachShadow !== 'function') {
    throw new Error('shadow-dom mount needs a container that supports attachShadow')
  }

  let state: EmbedState = 'mounted'
  let theme: EmbedTheme = config.theme ?? 'light'

  return {
    open() {
      if (state === 'mounted' || state === 'closed') {
        state = 'open'
      }
    },
    close() {
      if (state === 'mounted' || state === 'open') {
        state = 'closed'
      }
    },
    setTheme(nextTheme) {
      if (state !== 'destroyed') {
        theme = nextTheme
      }
    },
    destroy() {
      state = 'destroyed'
    },
    get state() {
      return state
    },
    get config() {
      return { ...config, theme }
    },
  }
}
