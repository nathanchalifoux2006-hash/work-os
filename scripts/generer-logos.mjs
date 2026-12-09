// Prépare les logos de WorkOS dans assets/logos/ (à lancer pendant le développement : npm run logos).
// 1. Logos monochromes Simple Icons (CC0)           → assets/logos/<nom>.svg  (recolorés par l'app)
// 2. Logos en couleur : Iconify skill-icons (MIT), logos (CC0), vscode-icons (MIT) → assets/logos/couleur/<id>.svg
// 3. Sinon : icône du site officiel du logiciel (adresse de config/installation.json) → assets/logos/couleur/<id>.png
// L'app n'a ensuite plus besoin d'Internet pour afficher les logos.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const sortie = join(racine, 'assets', 'logos')
const sortieCouleur = join(sortie, 'couleur')
mkdirSync(sortieCouleur, { recursive: true })
const lire = (f) => JSON.parse(readFileSync(join(racine, 'config', f + '.json'), 'utf8'))

// ---------- 1. Simple Icons (monochromes) ----------
const noms = new Set(['youtube', 'github'])
const cat = lire('catalogue')
for (const l of cat.logiciels) if (l.logo) noms.add(l.logo)
for (const f of ['musique', 'ia', 'messages']) for (const s of lire(f).services ?? lire(f).assistants ?? []) if (s.logo) noms.add(s.logo)
let mono = 0
for (const n of noms) {
  const src = join(racine, 'node_modules', 'simple-icons', 'icons', n + '.svg')
  if (!existsSync(src)) continue
  writeFileSync(join(sortie, n + '.svg'), readFileSync(src, 'utf8').replace('<svg ', '<svg fill="#0F1424" '))
  mono++
}
console.log(`${mono} logos monochromes`)

// ---------- 2. Logos en couleur (Iconify) ----------
const ensembles = ['skill-icons', 'logos', 'vscode-icons'].map((n) => [n, require(`@iconify-json/${n}/icons.json`)])
function svgIconify(ens, nom) {
  const j = ensembles.find(([n]) => n === ens)[1]
  const ic = j.icons[nom]
  if (!ic) return null
  const w = ic.width ?? j.width ?? 16
  const h = ic.height ?? j.height ?? 16
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ic.left ?? 0} ${ic.top ?? 0} ${w} ${h}">${ic.body}</svg>`
}
// Noms à essayer pour chaque logiciel (le premier trouvé gagne)
const CANDIDATS = {
  unreal: ['skill-icons:unrealengine', 'logos:unrealengine-icon'], unity: ['skill-icons:unity-light', 'logos:unity'], godot: ['skill-icons:godot-light', 'logos:godot-icon'],
  roblox: [], gamemaker: [], visualstudio: ['skill-icons:visualstudio-light', 'logos:visual-studio'], rider: ['logos:rider'], vscode: ['skill-icons:vscode-light', 'logos:visual-studio-code'],
  githubdesktop: ['skill-icons:github-light', 'logos:github-icon'], blender: ['skill-icons:blender-light', 'logos:blender'], maya: ['vscode-icons:file-type-maya'],
  photoshop: ['skill-icons:photoshop', 'logos:adobe-photoshop'], illustrator: ['skill-icons:illustrator', 'logos:adobe-illustrator'], premiere: ['skill-icons:premiere', 'logos:adobe-premiere'],
  aftereffects: ['skill-icons:aftereffects', 'logos:adobe-after-effects'], indesign: ['logos:adobe-indesign'], lightroomclassic: ['logos:adobe-lightroom'], lightroom: ['logos:adobe-lightroom'],
  figma: ['skill-icons:figma-light', 'logos:figma'], krita: ['vscode-icons:file-type-krita'], aseprite: ['vscode-icons:file-type-aseprite'], gimp: ['vscode-icons:file-type-gimp'],
  ableton: ['skill-icons:ableton-light'], sublime: ['skill-icons:sublime-light'], postman: ['skill-icons:postman', 'logos:postman-icon'], docker: ['skill-icons:docker', 'logos:docker-icon'],
  word: ['vscode-icons:file-type-word'], excel: ['vscode-icons:file-type-excel'], powerpoint: ['vscode-icons:file-type-powerpoint'], outlook: ['vscode-icons:file-type-outlook'],
  onenote: ['vscode-icons:file-type-onenote'], teams: ['logos:microsoft-teams'], notion: ['skill-icons:notion-light', 'logos:notion-icon'], obsidian: ['skill-icons:obsidian-light', 'logos:obsidian-icon'],
  miro: ['logos:miro-icon'], trello: ['logos:trello'], webstorm: ['skill-icons:webstorm-light', 'logos:webstorm'], cursor: ['logos:cursor-icon'], zed: [], filezilla: [], notepadpp: ['vscode-icons:file-type-notepadplusplus'],
  audacity: ['logos:audacity'], obs: ['logos:obs'], davinci: [], inkscape: ['logos:inkscape'], blockbench: [], renderdoc: [],
  // musique, IA, messages, formation
  spotify: ['logos:spotify-icon'], ytmusic: ['logos:youtube-icon'], soundcloud: ['logos:soundcloud'], deezer: ['logos:deezer'], tidal: [],
  claude: ['logos:claude-icon'], chatgpt: ['logos:openai-icon'], gemini: ['logos:google-gemini'],
  // IA des catégories
  claudecode: ['logos:claude-code', 'logos:claude-icon'], githubcopilot: ['logos:github-copilot'], perplexity: ['logos:perplexity-icon'], notebooklm: ['logos:notebook-lm'],
  midjourney: ['logos:midjourney'], runway: ['logos:runway-icon'], suno: ['logos:suno'], elevenlabs: ['logos:elevenlabs-icon'], lumaai: ['logos:luma-icon'], sora: ['logos:openai-icon'],
  instagram: ['skill-icons:instagram', 'logos:instagram-icon'], whatsapp: ['logos:whatsapp-icon'], messenger: ['logos:messenger'], discord: ['skill-icons:discord', 'logos:discord-icon'],
  telegram: ['logos:telegram'], udemy: ['logos:udemy-icon'], coursera: ['logos:coursera'], linkedinlearning: ['logos:linkedin-icon'], youtube: ['logos:youtube-icon'], github: ['logos:github-icon']
}
let couleur = 0
const trouves = new Set()
for (const [id, liste] of Object.entries(CANDIDATS)) {
  for (const c of liste) {
    const [ens, nom] = c.split(':')
    const svg = svgIconify(ens, nom)
    if (svg) {
      writeFileSync(join(sortieCouleur, id + '.svg'), svg)
      trouves.add(id)
      couleur++
      break
    }
  }
}
console.log(`${couleur} logos en couleur (Iconify)`)

// ---------- 3. Icône du site officiel pour les autres ----------
const installation = lire('installation').logiciels
const sitesFormation = (lire('sites').formation ?? []).map((f) => ({ id: f.id, page: f.url }))
const messages = lire('messages').services.map((s) => ({ id: s.id, page: s.url }))
const musique = lire('musique').services.map((s) => ({ id: s.id, page: s.web }))
const aChercher = [
  ...cat.logiciels.filter((l) => !trouves.has(l.id) && !l.aliasDe).map((l) => ({ id: l.id, page: installation[l.id]?.page ?? l.web })),
  ...[...sitesFormation, ...messages, ...musique].filter((x) => !trouves.has(x.id))
].filter((x) => x.page)

/** Lit la page d'accueil du site et télécharge sa plus grande icône déclarée (apple-touch-icon, icon 180/192/512, SVG). */
async function grandeIcone(page) {
  try {
    const base = new URL(page).origin
    const html = await (await fetch(base, { headers: { 'User-Agent': 'Mozilla/5.0 WorkOS-logos' }, redirect: 'follow' })).text()
    const liens = [...html.matchAll(/<link[^>]+rel=["'][^"']*(apple-touch-icon|icon)[^"']*["'][^>]*>/gi)].map((m) => m[0])
    const cand = liens
      .map((l) => ({ href: /href=["']([^"']+)["']/i.exec(l)?.[1], taille: Number(/sizes=["'](\d+)/i.exec(l)?.[1] ?? (/apple-touch/i.test(l) ? 180 : 0)), svg: /\.svg|image\/svg/i.test(l) }))
      .filter((c) => c.href && (c.taille >= 64 || c.svg))
      .sort((a, b) => Number(b.svg) - Number(a.svg) || b.taille - a.taille)
    for (const c of cand) {
      const url = new URL(c.href, base).toString()
      const r = await fetch(url)
      if (!r.ok) continue
      const buf = Buffer.from(await r.arrayBuffer())
      if (c.svg || buf.slice(0, 200).toString().includes('<svg')) return { ext: 'svg', buf }
      if (buf.readUInt32BE(0) === 0x89504e47) return { ext: 'png', buf }
    }
  } catch {
    /* site injoignable */
  }
  return null
}

let sites = 0
for (const { id, page } of aChercher) {
  const f = join(sortieCouleur, id + '.png')
  if (existsSync(f) && !process.argv.includes('--forcer')) continue
  const domaine = new URL(page).hostname
  try {
    const r = await fetch(`https://www.google.com/s2/favicons?domain=${domaine}&sz=128`)
    const buf = Buffer.from(await r.arrayBuffer())
    // icône trop petite (16 px agrandie = floue) : on cherche la grande icône déclarée par le site
    const largeur = buf.readUInt32BE(16)
    if (r.ok && largeur >= 48) {
      writeFileSync(f, buf)
      sites++
      continue
    }
    const grande = await grandeIcone(page)
    if (grande) {
      writeFileSync(grande.ext === 'svg' ? f.replace(/\.png$/, '.svg') : f, grande.buf)
      sites++
    } else if (r.ok && largeur >= 32) {
      writeFileSync(f, buf)
      sites++
    } else console.log(`  ${id} : pas d’icône assez grande sur ${domaine}`)
  } catch (e) {
    console.log(`  ${id} : impossible (${e.message})`)
  }
}
console.log(`${sites} icônes récupérées sur les sites officiels`)
