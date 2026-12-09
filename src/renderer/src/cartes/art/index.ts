// Les 142 dessins des cartes Élan, rangés par série. Chaque dessin est généré une seule fois puis gardé en mémoire.
import type { Art } from './outils'
import { AUBE } from './aube'
import { SOMMETS } from './sommets'
import { OCEAN } from './ocean'
import { COSMOS } from './cosmos'
import { FORET } from './foret'
import { ATELIER } from './atelier'
import { SAUVAGES } from './sauvages'
import { MYTHES } from './mythes'
import { ECLAT } from './eclat'

export const ART: Record<number, Art> = { ...AUBE, ...SOMMETS, ...OCEAN, ...COSMOS, ...FORET, ...ATELIER, ...SAUVAGES, ...MYTHES, ...ECLAT }

const memo = new Map<number, string>()
/**
 * Le dessin (contenu SVG) d'une carte. Ses dégradés ont un préfixe propre à la carte : si elle est affichée deux fois,
 * les deux copies ont des définitions identiques, donc le rendu reste juste. Généré une fois, puis gardé.
 */
export function dessin(n: number): string {
  let v = memo.get(n)
  if (v === undefined) {
    v = ART[n]?.(`c${n}_`) ?? ''
    memo.set(n, v)
  }
  return v
}
