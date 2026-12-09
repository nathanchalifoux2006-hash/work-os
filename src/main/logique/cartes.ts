// Tirage des boosters de cartes Élan (logique pure, testée) :
// - 5 cartes, triées pour que la plus rare arrive en dernier ;
// - cartes 1 à 3 presque toujours Communes, 4e et 5e plus généreuses ;
// - 1 booster sur 25 est brillant : 5 cartes de la série Éclat, toutes différentes, Rares ou mieux ;
// - le tout premier booster finit par une Légendaire ; après 15 boosters sans Légendaire ni mieux, la suivante est garantie.

import {
  CARTES,
  CHANCE_BRILLANT,
  ECLATS_DOUBLE,
  GARANTIE_LEGENDAIRE,
  ORDRE_RARETES,
  SERIE_ECLAT,
  TAUX_1_3,
  TAUX_4,
  TAUX_5,
  TAUX_BRILLANT,
  COUT_FABRIQUER,
  SECONDES_BOOSTER,
  fabricable,
  carte,
  type EtatCartes,
  type Rarete,
  type ResultatBooster
} from '../../shared/cartes'

export type Hasard = () => number

export const etatVide = (tranches = 0): EtatCartes => ({ stock: 1, ouverts: 0, heuresCreditees: Math.floor((tranches * SECONDES_BOOSTER) / 3600), tranchesCreditees: tranches, collection: {}, eclats: 0, sansLegendaire: 0, premierOffert: true, brillantsOuverts: 0 })

export function tirerRarete(taux: Partial<Record<Rarete, number>>, h: Hasard): Rarete {
  const total = Object.values(taux).reduce((a, b) => a + (b ?? 0), 0)
  let x = h() * total
  for (const [r, v] of Object.entries(taux) as [Rarete, number][]) {
    x -= v
    if (x < 0) return r
  }
  return Object.keys(taux).pop() as Rarete
}

const rang = (r: Rarete) => ORDRE_RARETES.indexOf(r)
const haut = (r: Rarete) => r === 'L' || r === 'M' || r === 'K'

function choisir(pool: number[], h: Hasard, deja: Set<number>, essais = 4) {
  let n = pool[Math.floor(h() * pool.length)]
  for (let i = 0; i < essais && deja.has(n); i++) n = pool[Math.floor(h() * pool.length)]
  return n
}

const POOL_NORMAL = new Map<Rarete, number[]>()
const POOL_ECLAT = new Map<Rarete, number[]>()
for (const c of CARTES) {
  const m = c.serie === SERIE_ECLAT ? POOL_ECLAT : POOL_NORMAL
  m.set(c.r, [...(m.get(c.r) ?? []), c.n])
}

/** Tire les 5 cartes d'un booster. Ne modifie rien : voir appliquerBooster. */
export function tirerBooster(h: Hasard, o: { premier?: boolean; sansLegendaire?: number; brillant?: boolean } = {}) {
  const brillant = o.brillant ?? (!o.premier && h() < CHANCE_BRILLANT)
  let sans = o.sansLegendaire ?? 0
  const deja = new Set<number>()
  let rarites: Rarete[]
  if (brillant) {
    rarites = Array.from({ length: 5 }, () => tirerRarete(TAUX_BRILLANT, h))
  } else {
    rarites = [TAUX_1_3, TAUX_1_3, TAUX_1_3, TAUX_4, TAUX_5].map((t) => tirerRarete(t, h))
    if (o.premier) rarites[4] = 'L'
  }
  rarites.sort((a, b) => rang(a) - rang(b))
  if (!brillant) {
    if (rarites.some(haut)) sans = 0
    else if (sans + 1 >= GARANTIE_LEGENDAIRE) {
      rarites[4] = tirerRarete({ L: 75, M: 20, K: 5 }, h)
      sans = 0
    } else sans++
  }
  const cartes = rarites.map((r) => {
    const pools = brillant ? POOL_ECLAT : POOL_NORMAL
    // série Éclat : 5 cartes toutes différentes ; si une rareté est épuisée dans le booster, on prend la voisine
    let pool = (pools.get(r) ?? []).filter((n) => !brillant || !deja.has(n))
    if (!pool.length) pool = [...pools.values()].flat().filter((n) => !deja.has(n))
    const n = choisir(pool, h, deja)
    deja.add(n)
    return n
  })
  // tri final par rareté (puis numéro) : la plus rare en dernier
  cartes.sort((a, b) => rang(carte(a).r) - rang(carte(b).r) || a - b)
  return { brillant, cartes, sansLegendaire: brillant ? sans : sans }
}

/** Ajoute le booster à la collection : nouvelles cartes, éclats d'étoile pour les doubles. */
export function appliquerBooster(etat: EtatCartes, tirage: { brillant: boolean; cartes: number[]; sansLegendaire: number }): { etat: EtatCartes; resultat: ResultatBooster } {
  const collection = { ...etat.collection }
  let eclats = etat.eclats
  const cartes = tirage.cartes.map((n) => {
    const nouvelle = !collection[n]
    collection[n] = (collection[n] ?? 0) + 1
    const gain = nouvelle ? 0 : ECLATS_DOUBLE[carte(n).r]
    eclats += gain
    return { n, nouvelle, eclats: gain }
  })
  return {
    etat: { ...etat, collection, eclats, stock: Math.max(0, etat.stock - 1), ouverts: etat.ouverts + 1, premierOffert: false, sansLegendaire: tirage.sansLegendaire, brillantsOuverts: etat.brillantsOuverts + (tirage.brillant ? 1 : 0) },
    resultat: { brillant: tirage.brillant, cartes }
  }
}

/** Fabrique une carte manquante avec les éclats d'étoile (pas les Couronnes ni la série Éclat). */
export function fabriquer(etat: EtatCartes, n: number): EtatCartes | null {
  const c = carte(n)
  const cout = COUT_FABRIQUER[c?.r]
  if (!c || !fabricable(c) || cout === undefined || etat.collection[n] || etat.eclats < cout) return null
  return { ...etat, eclats: etat.eclats - cout, collection: { ...etat.collection, [n]: 1 } }
}

/** Tranches de 30 min déjà changées en boosters (anciens états : comptés en heures). */
export const tranchesCreditees = (e: EtatCartes) => e.tranchesCreditees ?? Math.floor((e.heuresCreditees * 3600) / SECONDES_BOOSTER)

/** 30 minutes de création = un booster. Le temps fait avant l'arrivée des boosters ne compte pas. */
export function crediterHeures(etat: EtatCartes, secondesCreation: number): { etat: EtatCartes; gagnes: number } {
  const tranches = Math.floor(secondesCreation / SECONDES_BOOSTER)
  const deja = tranchesCreditees(etat)
  const gagnes = Math.max(0, tranches - deja)
  if (!gagnes) return { etat, gagnes: 0 }
  return { etat: { ...etat, stock: etat.stock + gagnes, tranchesCreditees: tranches, heuresCreditees: Math.floor(secondesCreation / 3600) }, gagnes }
}

export const nbDifferentes = (etat: EtatCartes) => Object.keys(etat.collection).filter((k) => etat.collection[+k] > 0).length
