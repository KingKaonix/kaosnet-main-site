import { afterEach, vi } from 'vitest'

// Stand-in icon component for tests that never render icons.
const Icon = () => ({ className: 'lucide-icon', style: {} })

// lucide-svelte ships Svelte components vitest cannot transform. Content tests only
// assert text, never render icons, so every icon resolves to a stand-in component.
vi.mock('lucide-svelte', () => ({
  Icon,
  AArrowDown: Icon,
  AArrowUp: Icon,
  AppWindowIcon: Icon,
  BotIcon: Icon,
  BookOpenCheckIcon: Icon,
  CalendarClockIcon: Icon,
  GlobeIcon: Icon,
  HandshakeIcon: Icon,
  MessageCircleQuestionIcon: Icon,
  RouteIcon: Icon,
  StarIcon: Icon,
}))

// next/font only runs inside the Next compiler, so tests get a stand-in with the same shape.
vi.mock('next/font/google', () => ({
  Syne: () => ({ className: 'font-syne', style: { fontFamily: 'Syne' } }),
}))

// jsdom lacks these browser APIs, which next-themes and Base UI reach for.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
}))

afterEach(() => {
  vi.restoreAllMocks()
})
