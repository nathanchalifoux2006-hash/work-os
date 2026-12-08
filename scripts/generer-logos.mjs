// Copie les logos utilisés par WorkOS depuis le paquet npm « simple-icons » (licence CC0)
// vers assets/logos/. À lancer une seule fois pendant le développement : npm run logos
// L'app n'a ensuite plus besoin d'Internet pour afficher les logos.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const sortie = join(racine, 'assets', 'logos')
mkdirSync(sortie, { recursive: true })

const noms = new Set()
const cat = JSON.parse(readFileSync(join(racine, 'config', 'catalogue.json'), 'utf8'))
for (const l of cat.logiciels) if (l.logo) noms.add(l.logo)
for (const f of ['musique', 'ia']) {
  const c = JSON.parse(readFileSync(join(racine, 'config', f + '.json'), 'utf8'))
  for (const s of c.services ?? c.assistants ?? []) if (s.logo) noms.add(s.logo)
}
noms.add('youtube')

let ok = 0
const manquants = []
for (const n of noms) {
  const src = join(racine, 'node_modules', 'simple-icons', 'icons', n + '.svg')
  if (!existsSync(src)) {
    manquants.push(n)
    continue
  }
  // Les icônes Simple Icons sont noires ; WorkOS les recolore à l'affichage.
  writeFileSync(join(sortie, n + '.svg'), readFileSync(src, 'utf8').replace('<svg ', '<svg fill="#0F1424" '))
  ok++
}
console.log(`${ok} logos copiés dans assets/logos/`)
if (manquants.length) console.log('Introuvables (initiales ou icône de l’exécutable à la place) :', manquants.join(', '))
