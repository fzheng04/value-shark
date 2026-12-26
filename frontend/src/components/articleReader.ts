// Only add publisher-approved embed endpoints, never arbitrary article URLs.
const embedPaths = new Map<string, string>()

export function canEmbed(url: URL) {
  const prefix = embedPaths.get(url.origin)
  return url.protocol === 'https:' && !!prefix && url.pathname.startsWith(prefix)
}

let reader: Window | null = null

/** Keep a handle across dashboard views without giving the publisher an opener. */
export function openReader(url: URL): boolean {
  if (url.protocol !== 'https:') return false
  try {
    if (!reader || reader.closed) {
      const width = Math.min(720, window.screen.availWidth || 720)
      const height = Math.min(960, window.screen.availHeight || 900)
      const left = window.screenX + Math.max(0, window.outerWidth - width)
      reader = window.open('', '_blank', `popup,width=${width},height=${height},left=${left},top=${window.screenY}`)
      if (!reader) return false
      reader.opener = null
    }
    reader.location.replace(url.href)
  } catch {
    // Browser isolation can prevent navigation. Leave the anchor's default action intact.
    reader = null
    return false
  }
  reader.focus()
  return true
}
