/** Populated only in the portable HTML build. */
declare const __CAMPUS_ART__: Record<string, string> | null
export function artUrl(name: string) {
  return typeof __CAMPUS_ART__ !== 'undefined' && __CAMPUS_ART__
    ? __CAMPUS_ART__[name]
    : import.meta.env.BASE_URL + name
}
