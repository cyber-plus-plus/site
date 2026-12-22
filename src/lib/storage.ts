/** localStorage wrapper that never throws (private mode, blocked storage…). */
export const storage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      /* ignore */
    }
  },
}

export const STORAGE_KEYS = {
  locale: 'cyberpp.locale',
  theme: 'cyberpp.theme',
} as const
