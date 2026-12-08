// GitHub dans l'onglet Stats : calendrier des contributions + derniers commits de ton compte.
// Sans jeton : données publiques (calendrier public + recherche de commits publics).
// Avec un jeton (optionnel, chiffré avec la protection de Windows) : dépôts privés compris.

import { net, safeStorage } from 'electron'
import { gerer } from './ipc'
import { kvLire, kvEcrire } from './db'
import { modules } from './modules'

interface DonneesGithub {
  utilisateur: string
  avatar?: string
  total: number
  jours: { date: string; n: number }[]
  commits: { message: string; depot: string; date: string; url: string }[]
  maj: number
  prive: boolean
}

const ENTETES = { 'User-Agent': 'WorkOS', Accept: 'application/vnd.github+json' }

function jeton(): string | null {
  const c = kvLire<string | null>('githubJeton', null)
  if (!c) return null
  try {
    return safeStorage.decryptString(Buffer.from(c, 'base64'))
  } catch {
    return null
  }
}

async function json(url: string, auth: string | null) {
  const r = await net.fetch(url, { headers: { ...ENTETES, ...(auth ? { Authorization: `Bearer ${auth}` } : {}) } })
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status}`)
  return r.json()
}

/** Calendrier public : https://github.com/users/<nom>/contributions (page HTML). */
async function calendrierPublic(utilisateur: string) {
  const r = await net.fetch(`https://github.com/users/${encodeURIComponent(utilisateur)}/contributions`, { headers: { 'User-Agent': 'WorkOS' } })
  if (!r.ok) throw new Error(r.status === 404 ? 'Utilisateur GitHub introuvable' : `GitHub a répondu ${r.status}`)
  const html = await r.text()
  const jours: { date: string; n: number }[] = []
  // chaque case : <td ... data-date="2026-03-04" id="contribution-day-component-..." data-level="2"> + <tool-tip for="...">3 contributions on ...</tool-tip>
  const infos = new Map<string, number>()
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = /^(\d+)\s+contribution/.exec(m[2].trim())
    infos.set(m[1], n ? Number(n[1]) : 0)
  }
  for (const m of html.matchAll(/<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*>/g)) jours.push({ date: m[1], n: infos.get(m[2]) ?? 0 })
  if (!jours.length) for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)) jours.push({ date: m[1], n: Number(m[2]) })
  jours.sort((a, b) => a.date.localeCompare(b.date))
  const total = Number(/([\d,]+)\s+contributions?\s+in the last year/i.exec(html)?.[1]?.replace(/,/g, '') ?? jours.reduce((a, j) => a + j.n, 0))
  return { jours, total }
}

/** Avec jeton : calendrier GraphQL (privé compris si autorisé dans les réglages GitHub). */
async function calendrierPrive(auth: string) {
  const r = await net.fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...ENTETES, Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '{ viewer { login avatarUrl contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }' })
  })
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status} (jeton invalide ?)`)
  const v = (await r.json()).data.viewer
  const cal = v.contributionsCollection.contributionCalendar
  return { login: v.login as string, avatar: v.avatarUrl as string, total: cal.totalContributions as number, jours: cal.weeks.flatMap((w: any) => w.contributionDays.map((d: any) => ({ date: d.date, n: d.contributionCount }))) }
}

/** Secours : activité publique récente (poussées de commits). */
async function activiteRecente(utilisateur: string, auth: string | null) {
  const ev = await json(`https://api.github.com/users/${encodeURIComponent(utilisateur)}/events${auth ? '' : '/public'}?per_page=50`, auth)
  const res: { message: string; depot: string; date: string; url: string }[] = []
  for (const e of ev ?? []) {
    if (e.type !== 'PushEvent') continue
    const commits = e.payload?.commits ?? []
    if (commits.length) for (const c of commits.slice(-3).reverse()) res.push({ message: String(c.message ?? '').split('\n')[0].slice(0, 120), depot: e.repo?.name ?? '', date: e.created_at, url: `https://github.com/${e.repo?.name}/commit/${c.sha}` })
    else res.push({ message: `Commits poussés sur ${String(e.payload?.ref ?? '').replace('refs/heads/', '') || 'une branche'}`, depot: e.repo?.name ?? '', date: e.created_at, url: `https://github.com/${e.repo?.name}` })
    if (res.length >= 12) break
  }
  return res
}

async function commitsRecents(utilisateur: string, auth: string | null) {
  const r = await commitsRecherche(utilisateur, auth).catch(() => [])
  return r.length ? r : activiteRecente(utilisateur, auth).catch(() => [])
}

async function commitsRecherche(utilisateur: string, auth: string | null) {
  const r = await json(`https://api.github.com/search/commits?q=author:${encodeURIComponent(utilisateur)}&sort=author-date&order=desc&per_page=30`, auth)
  const demain = Date.now() + 86400_000
  return (r.items ?? [])
    .filter((c: any) => new Date(c.commit?.author?.date ?? 0).getTime() <= demain) // certains commits ont une fausse date future
    .slice(0, 12)
    .map((c: any) => ({
    message: String(c.commit?.message ?? '').split('\n')[0].slice(0, 120),
    depot: c.repository?.full_name ?? '',
    date: c.commit?.author?.date ?? '',
    url: c.html_url
  }))
}

export async function donneesGithub(forcer = false): Promise<DonneesGithub | null> {
  const utilisateur = kvLire<string>('githubUtilisateur', '')
  if (!utilisateur) return null
  const cache = kvLire<DonneesGithub | null>('githubCache', null)
  if (!forcer && cache && cache.utilisateur === utilisateur && Date.now() - cache.maj < 10 * 60_000) return cache
  const auth = jeton()
  let res: DonneesGithub
  if (auth) {
    const c = await calendrierPrive(auth)
    res = { utilisateur: c.login, avatar: c.avatar, total: c.total, jours: c.jours, commits: await commitsRecents(c.login, auth).catch(() => []), maj: Date.now(), prive: true }
  } else {
    const [c, commits, profil] = await Promise.all([calendrierPublic(utilisateur), commitsRecents(utilisateur, null).catch(() => []), json(`https://api.github.com/users/${encodeURIComponent(utilisateur)}`, null).catch(() => null)])
    res = { utilisateur, avatar: profil?.avatar_url, total: c.total, jours: c.jours, commits, maj: Date.now(), prive: false }
  }
  kvEcrire('githubCache', res)
  return res
}

modules.push({
  nom: 'github',
  demarrer() {
    gerer('github:donnees', (forcer?: boolean) => donneesGithub(!!forcer))
    gerer('github:config', () => ({ utilisateur: kvLire<string>('githubUtilisateur', ''), jeton: !!kvLire('githubJeton', null) }))
    gerer('github:configurer', async (utilisateur: string, nouveauJeton?: string | null) => {
      const u = (utilisateur || '').trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//, '').split('/')[0]
      if (u && !/^[a-zA-Z0-9-]{1,39}$/.test(u)) throw new Error('Nom d’utilisateur GitHub invalide')
      kvEcrire('githubUtilisateur', u)
      if (nouveauJeton === null) kvEcrire('githubJeton', null)
      else if (nouveauJeton) {
        if (!safeStorage.isEncryptionAvailable()) throw new Error('Chiffrement indisponible : le jeton ne peut pas être gardé en sécurité.')
        kvEcrire('githubJeton', safeStorage.encryptString(nouveauJeton.trim()).toString('base64'))
      }
      kvEcrire('githubCache', null)
      return u ? donneesGithub(true) : null
    })
  }
})
