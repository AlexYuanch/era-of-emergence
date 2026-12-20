/** Locale is a display preference. Replay and stock math never branch on it. */
export type Locale = 'zh' | 'en'
export const LOCALE_KEY = 'eoe:locale'
function initial(): Locale {
  if (typeof window === 'undefined') return 'zh'
  try {
    return window.localStorage.getItem(LOCALE_KEY) === 'zh' ? 'zh' : 'en'
  } catch {
    return 'en'
  }
}
let current: Locale = initial()
export const getLocale = () => current
export const isEn = () => current === 'en'
export const tr = (zh: string, en: string): string => (current === 'en' ? en : zh)

export function setLocale(value: Locale) {
  current = value
  if (typeof window !== 'undefined') {
    document.documentElement.lang = isEn() ? 'en' : 'zh-CN'
    document.title = tr('涌现纪元 · Era of Emergence', 'Era of Emergence · 涌现纪元')
    try {
      window.localStorage.setItem(LOCALE_KEY, value)
    } catch {
      /* session only */
    }
  }
}

/** Dynamic lookup for static captions that are exported as a string map. */
export function labels<K extends string>(zh: Record<K, string>, en: Record<K, string>): Record<K, string> {
  const result = {} as Record<K, string>
  for (const k of Object.keys(zh) as K[])
    Object.defineProperty(result, k, { enumerable: true, get: () => tr(zh[k], en[k]) })
  return result
}
