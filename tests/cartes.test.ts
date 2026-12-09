import { describe, it, expect } from 'vitest'
import { CARTES, NB_CARTES, ORDRE_RARETES, SERIE_ECLAT, estEclat, pleineIllustration, carte, type Rarete } from '../src/shared/cartes'
import { appliquerBooster, crediterHeures, etatVide, fabriquer, tirerBooster, tirerRarete } from '../src/main/logique/cartes'

const hasard = (s: number) => {
  s = s % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const rang = (r: Rarete) => ORDRE_RARETES.indexOf(r)

describe('catalogue des cartes Élan', () => {
  it('142 cartes, toutes différentes', () => {
    expect(NB_CARTES).toBe(142)
    expect(new Set(CARTES.map((c) => c.nom)).size).toBe(142)
    expect(new Set(CARTES.map((c) => c.citation)).size).toBe(142)
  })
  it('chaque série a 6 Communes, 4 Peu communes, 2 Rares, 1 Épique, 1 Légendaire, 1 Mythique', () => {
    for (let s = 0; s < 8; s++) {
      const cs = CARTES.filter((c) => c.serie === s)
      const n = (r: Rarete) => cs.filter((c) => c.r === r).length
      expect([n('C'), n('P'), n('R'), n('E'), n('L'), n('M')]).toEqual([6, 4, 2, 1, 1, 1])
    }
  })
  it('la série Éclat : 20 cartes Rares ou mieux, toutes en pleine illustration', () => {
    const e = CARTES.filter(estEclat)
    expect(e.length).toBe(20)
    expect(e.every((c) => rang(c.r) >= rang('R') && pleineIllustration(c))).toBe(true)
  })
})

describe('tirage des boosters', () => {
  it('5 cartes, la plus rare en dernier', () => {
    const h = hasard(7)
    for (let k = 0; k < 500; k++) {
      const t = tirerBooster(h, { sansLegendaire: 0 })
      expect(t.cartes.length).toBe(5)
      const rs = t.cartes.map((n) => rang(carte(n).r))
      expect([...rs].sort((a, b) => a - b)).toEqual(rs)
    }
  })
  it('le premier booster finit par une Légendaire et n’est jamais brillant', () => {
    const t = tirerBooster(hasard(3), { premier: true })
    expect(t.brillant).toBe(false)
    expect(carte(t.cartes[4]).r).toBe('L')
  })
  it('booster brillant : 5 cartes Éclat différentes, Rares ou mieux', () => {
    const h = hasard(11)
    for (let k = 0; k < 200; k++) {
      const t = tirerBooster(h, { brillant: true })
      expect(new Set(t.cartes).size).toBe(5)
      expect(t.cartes.every((n) => carte(n).serie === SERIE_ECLAT && rang(carte(n).r) >= rang('R'))).toBe(true)
    }
  })
  it('un booster normal ne contient jamais de carte Éclat', () => {
    const h = hasard(5)
    for (let k = 0; k < 2000; k++) {
      const t = tirerBooster(h, { brillant: false })
      expect(t.cartes.some((n) => estEclat(carte(n)))).toBe(false)
    }
  })
  it('garantie : après 15 boosters sans Légendaire, la suivante en contient une', () => {
    const toujoursCommun = () => 0.001
    const t = tirerBooster(toujoursCommun, { sansLegendaire: 14, brillant: false })
    expect(['L', 'M', 'K']).toContain(carte(t.cartes[4]).r)
    expect(t.sansLegendaire).toBe(0)
  })
  it('taux : environ 1 booster brillant sur 25, une Légendaire ou mieux environ 1 sur 9', () => {
    const h = hasard(99)
    let brillants = 0
    let hauts = 0
    const N = 20000
    for (let k = 0; k < N; k++) {
      const t = tirerBooster(h, { sansLegendaire: 0 })
      if (t.brillant) brillants++
      else if (t.cartes.some((n) => 'LMK'.includes(carte(n).r))) hauts++
    }
    expect(brillants / N).toBeGreaterThan(0.03)
    expect(brillants / N).toBeLessThan(0.05)
    expect(hauts / (N - brillants)).toBeGreaterThan(0.09)
    expect(hauts / (N - brillants)).toBeLessThan(0.14)
  })
  it('tirerRarete respecte les poids', () => {
    expect(tirerRarete({ C: 100 }, () => 0.5)).toBe('C')
    expect(tirerRarete({ C: 50, P: 50 }, () => 0.75)).toBe('P')
  })
})

describe('collection', () => {
  it('le premier booster est offert, le temps d’avant ne compte pas ; 30 min = 1 booster', () => {
    const e = etatVide(80) // 40 h déjà faites
    expect(e.stock).toBe(1)
    expect(crediterHeures(e, 40.4 * 3600).gagnes).toBe(0)
    const { etat, gagnes } = crediterHeures(e, 41.6 * 3600)
    expect(gagnes).toBe(3)
    expect(etat.stock).toBe(4)
  })
  it('un ancien état (compté en heures) reprend sans donner de boosters en trop', () => {
    const ancien = { ...etatVide(0), heuresCreditees: 40, tranchesCreditees: undefined }
    expect(crediterHeures(ancien, 40.2 * 3600).gagnes).toBe(0)
    expect(crediterHeures(ancien, 40.6 * 3600).gagnes).toBe(1)
  })
  it('les doubles donnent des éclats d’étoile, le stock baisse', () => {
    const e = etatVide(0)
    const a = appliquerBooster(e, { brillant: false, cartes: [1, 1, 2, 16, 14], sansLegendaire: 0 })
    expect(a.etat.stock).toBe(0)
    expect(a.etat.premierOffert).toBe(false)
    expect(a.resultat.cartes.map((c) => c.nouvelle)).toEqual([true, false, true, true, true])
    expect(a.etat.eclats).toBe(5)
    expect(a.etat.collection[1]).toBe(2)
  })
  it('fabriquer une carte manquante avec les éclats (pas les Couronnes ni la série Éclat)', () => {
    const e = { ...etatVide(0), eclats: 5000 }
    const f = fabriquer(e, 2)!
    expect(f.collection[2]).toBe(1)
    expect(f.eclats).toBe(5000 - 40)
    expect(fabriquer(f, 2)).toBeNull()
    expect(fabriquer(e, 121)).toBeNull()
    expect(fabriquer(e, 130)).toBeNull()
    expect(fabriquer({ ...e, eclats: 10 }, 2)).toBeNull()
  })
})
