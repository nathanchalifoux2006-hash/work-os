// Vérifie si une adresse web fait partie des sites autorisés.
// Un domaine autorise aussi tous ses sous-domaines.

export function hoteDe(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.protocol === 'about:' || u.protocol === 'data:' || u.protocol === 'blob:') return null
    return u.hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return null
  }
}

export function normaliserDomaine(d: string): string {
  let s = d.trim().toLowerCase()
  s = s.replace(/^[a-z]+:\/\//, '')
  s = s.split('/')[0].split('?')[0].split('#')[0]
  s = s.replace(/:\d+$/, '')
  return s.replace(/^www\./, '').replace(/^\*\./, '')
}

export function domaineCorrespond(hote: string, domaine: string): boolean {
  const h = normaliserDomaine(hote)
  const d = normaliserDomaine(domaine)
  if (!h || !d) return false
  return h === d || h.endsWith('.' + d)
}

export function estAutorise(url: string, domaines: string[]): boolean {
  const u = url.trim()
  if (u.startsWith('about:') || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('devtools:')) return true
  const h = hoteDe(u)
  if (!h) return false
  return domaines.some((d) => domaineCorrespond(h, d))
}

/** Transforme ce que l'utilisateur tape dans la barre d'adresse en URL. */
export function versUrl(saisie: string): string {
  const s = saisie.trim()
  if (/^https?:\/\//i.test(s)) return s
  if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(s)) return 'https://' + s
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s)
}

/**
 * Programme qui ouvre un navigateur (Chrome, Edge, Brave, Firefox, Opera, Vivaldi) ou une appli web installée
 * depuis l'un d'eux (chrome_proxy.exe) : lancé tel quel, il échapperait aux restrictions de WorkOS.
 */
export function estCibleNavigateur(cible: string): boolean {
  const c = cible.trim().replace(/\//g, '\\')
  return /(^|\\)(chrome|msedge|brave|firefox|vivaldi|chrome_proxy|msedge_proxy|brave_proxy)\.exe$/i.test(c) || /\\opera[^\\]*\\(launcher|opera)\.exe$/i.test(c)
}
