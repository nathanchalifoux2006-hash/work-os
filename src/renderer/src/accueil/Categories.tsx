// Catégories, panneau des logiciels, recherche, ajout manuel, favoris et masquage.

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { Tuile } from '../composants/Tuile'
import { Modale } from '../composants/Modale'
import { api, rgba } from '../lib/api'
import { jouer } from '../lib/sons'
import { demanderJeton, maj, toast, useMagasin, VIDE } from '../lib/store'
import type { LogicielDetecte } from '../../../shared/types'

export function couleurDe(l: LogicielDetecte, cats: { id: string; couleur: string }[]) {
  return cats.find((c) => c.id === l.categories[0])?.couleur ?? '#5B6478'
}

export function Categories() {
  const scan = useMagasin((e) => e.scan)
  const sel = useMagasin((e) => e.categorie)
  const recherche = useMagasin((e) => e.recherche)
  const [anim, setAnim] = useState(0)
  const [ajout, setAjout] = useState(false)
  const [menu, setMenu] = useState<{ l: LogicielDetecte; x: number; y: number } | null>(null)
  const [voirMasques, setVoirMasques] = useState(false)
  const panneauApps = useRef<HTMLDivElement>(null)
  const champ = useRef<HTMLInputElement>(null)

  // Taper n'importe où filtre les logiciels et les projets.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement
      if (cible && (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA' || cible.isContentEditable)) return
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key.length === 1 && /\S/.test(e.key)) {
        champ.current?.focus()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const cats = scan?.categories ?? []
  const logiciels = (scan?.logiciels ?? []).filter((l) => voirMasques || !l.masque)
  const cat = cats.find((c) => c.id === sel) ?? cats[0]
  // 10 logiciels max par catégorie, plus leur rangée d'IA (8 max)
  const dansCat = cat
    ? [...logiciels.filter((l) => l.categories.includes(cat.id) && !l.ia).slice(0, 10), ...logiciels.filter((l) => l.categories.includes(cat.id) && l.ia).slice(0, 8)]
    : []
  const resultats = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    if (!q) return []
    const n = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    return logiciels.filter((l) => !l.aliasDe && (n(l.nom).includes(n(q)) || n(l.nomLong ?? '').includes(n(q)))).sort((a, b) => Number(b.installe) - Number(a.installe))
  }, [recherche, logiciels])

  async function choisirCategorie(id: string) {
    jouer('whoosh')
    maj({ categorie: id, recherche: '' })
    setAnim((a) => a + 1)
    // On fait défiler jusqu'aux logiciels de la catégorie (ils sont sous la grille), en douceur
    setTimeout(() => {
      const el = panneauApps.current
      const zone = document.getElementById('defilement')
      if (!el || !zone) return
      const r = el.getBoundingClientRect()
      // les logiciels au centre de l'écran (s'ils tiennent), sinon leur haut juste sous la barre
      const haut = 100
      const visible = window.innerHeight - haut
      const decalage = r.height < visible ? r.top + r.height / 2 - (haut + visible / 2) : r.top - haut - 10
      if (Math.abs(decalage) > 40) zone.scrollBy({ top: decalage, behavior: 'smooth' })
    }, 60)
  }

  async function rescanner() {
    toast('Recherche des logiciels installés…')
    const r = await api('scan', true)
    if (r) {
      maj({ scan: r })
      toast(`${r.logiciels.filter((l: LogicielDetecte) => l.installe).length} logiciels trouvés`, 'succes')
    }
  }

  async function basculerFavori(l: LogicielDetecte) {
    await api('favori', l.id, !l.favori)
    maj((e) => ({ scan: e.scan && { ...e.scan, logiciels: e.scan.logiciels.map((x) => (x.id === l.id ? { ...x, favori: !l.favori } : x)) } }))
    jouer('coche')
  }

  async function basculerMasque(l: LogicielDetecte) {
    await api('masquer', l.id, !l.masque)
    maj((e) => ({ scan: e.scan && { ...e.scan, logiciels: e.scan.logiciels.map((x) => (x.id === l.id ? { ...x, masque: !l.masque } : x)) } }))
  }

  return (
    <section className="flex flex-col gap-[14px]">
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <h2 className="m-0 text-[20px] font-bold tracking-tight">Catégories</h2>
        <div className="flex items-center gap-2">
          <Verre rayon={999} className="flex items-center gap-2 px-4" style={{ width: 320, maxWidth: '100%', height: 44 }}>
            <Icone nom="loupe" taille={16} couleur="var(--texte2)" epaisseur={2} />
            <label htmlFor="recherche" className="masque-lecteur">
              Rechercher
            </label>
            <input
              ref={champ}
              id="recherche"
              type="search"
              value={recherche}
              onChange={(e) => maj({ recherche: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  maj({ recherche: '' })
                  ;(e.target as HTMLInputElement).blur()
                }
                if (e.key === 'Enter' && resultats[0]) document.querySelector<HTMLButtonElement>('[data-resultat] [data-nav]')?.click()
              }}
              placeholder="Rechercher un logiciel ou un projet"
              className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px]"
              style={{ color: 'var(--texte)' }}
            />
          </Verre>
          <button className="btn-verre souleve w-11 h-11 flex items-center justify-center p-0" title="Re-scanner les logiciels installés" aria-label="Re-scanner" onClick={rescanner}>
            <Icone nom="rafraichir" taille={17} />
          </button>
          <button
            className="btn-verre souleve w-11 h-11 flex items-center justify-center p-0"
            title="Ajouter un logiciel"
            aria-label="Ajouter un logiciel"
            onClick={() => setAjout(true)}
          >
            <Icone nom="plus" taille={18} />
          </button>
        </div>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))' }}>
        {cats.map((c) => {
          const s = c.id === cat?.id && !recherche
          const n = logiciels.filter((l) => l.categories.includes(c.id) && l.installe).length
          return (
            <Verre
              key={c.id}
              as={'div'}
              rayon={22}
              role="button"
              tabIndex={0}
              data-nav
              aria-pressed={s}
              className="souleve flex flex-col items-start gap-[10px] text-left cursor-pointer"
              style={{
                padding: '14px 12px',
                background: s ? `linear-gradient(165deg, var(--verre-haut), ${rgba(c.couleur, 0.22)})` : undefined,
                borderColor: s ? rgba(c.couleur, 0.45) : undefined
              }}
              onMouseEnter={() => jouer('tick')}
              onClick={() => choisirCategorie(c.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && choisirCategorie(c.id)}
            >
              <span className="profondeur w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: s ? c.couleur : rgba(c.couleur, 0.12), transition: 'background .35s' }}>
                <Icone nom={c.icone} taille={20} couleur={s ? '#fff' : c.couleur} />
              </span>
              <span className="text-[14px] font-semibold leading-tight" style={{ color: 'var(--texte)' }}>
                {c.nom}
              </span>
              <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                {n} installé{n > 1 ? 's' : ''}
              </span>
            </Verre>
          )
        })}
      </div>

      <Verre ref={panneauApps} rayon={28} className="p-5 flex flex-col gap-4" style={{ scrollMarginTop: 110 }}>
        {recherche ? (
          <>
            <div className="flex items-center gap-[10px]">
              <Icone nom="loupe" taille={16} couleur="var(--texte2)" />
              <h3 className="m-0 text-[17px] font-bold">Résultats pour « {recherche} »</h3>
              <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
                {resultats.length} logiciel{resultats.length > 1 ? 's' : ''}
              </span>
            </div>
            <div data-resultat className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(86px, 1fr))' }}>
              {resultats.map((l, i) => (
                <div key={l.id} onContextMenu={(e) => (e.preventDefault(), setMenu({ l, x: e.clientX, y: e.clientY }))}>
                  <Tuile l={l} couleur={couleurDe(l, cats)} delai={i * 30} />
                </div>
              ))}
              {resultats.length === 0 && (
                <span className="text-[14px]" style={{ color: 'var(--texte2)' }}>
                  Aucun logiciel ne correspond.
                </span>
              )}
            </div>
          </>
        ) : cat ? (
          <>
            <div className="flex items-center gap-[10px] flex-wrap">
              <span className="w-[10px] h-[10px] rounded-full" style={{ background: cat.couleur }} />
              <h3 className="m-0 text-[17px] font-bold">{cat.nom}</h3>
              <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
                {dansCat.filter((l) => l.installe && !l.ia).length} installés sur {dansCat.filter((l) => !l.ia).length}
              </span>
              <span className="ml-auto text-[12px]" style={{ color: 'var(--texte2)' }}>
                En couleur : installé · Grisé : pas installé · Clic droit : épingler ou masquer
              </span>
            </div>
            <div key={anim} className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(86px, 1fr))' }}>
              {dansCat.filter((l) => !l.ia).map((l, i) => (
                <div key={l.id} onContextMenu={(e) => (e.preventDefault(), setMenu({ l, x: e.clientX, y: e.clientY }))} style={{ opacity: l.masque ? 0.4 : 1 }}>
                  <Tuile l={l} couleur={cat.couleur} delai={i * 40} />
                </div>
              ))}
            </div>
            {/* IA de cette catégorie (Claude Code pour coder, Gemini ou Midjourney pour les images, Suno pour la musique…) */}
            {dansCat.some((l) => l.ia) && (
              <>
                <div className="flex items-center gap-2 mt-1">
                  <Icone nom="etincelle" taille={14} couleur="#8B5CF6" />
                  <span className="text-[13px] font-semibold">Avec l’IA</span>
                  <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                    s’ouvrent dans ton navigateur, ou leur appli si elle est installée
                  </span>
                </div>
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(86px, 1fr))' }}>
                  {dansCat.filter((l) => l.ia).map((l, i) => (
                    <div key={l.id} onContextMenu={(e) => (e.preventDefault(), setMenu({ l, x: e.clientX, y: e.clientY }))} style={{ opacity: l.masque ? 0.4 : 1 }}>
                      <Tuile l={l} couleur="#8B5CF6" delai={i * 40} />
                    </div>
                  ))}
                </div>
              </>
            )}
            {logiciels.length < (scan?.logiciels.length ?? 0) || voirMasques ? (
              <button className="self-start border-0 bg-transparent text-[12px] p-0" style={{ color: 'var(--texte2)' }} onClick={() => setVoirMasques((v) => !v)}>
                {voirMasques ? 'Cacher les logiciels masqués' : 'Voir les logiciels masqués'}
              </button>
            ) : null}
          </>
        ) : (
          <span style={{ color: 'var(--texte2)' }}>Recherche des logiciels installés…</span>
        )}
      </Verre>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="menu-verre fixed z-50 p-2 flex flex-col gap-1"
            style={{ left: menu.x, top: menu.y, borderRadius: 16 }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            onMouseLeave={() => setMenu(null)}
          >
            {[
              { t: menu.l.favori ? 'Retirer des favoris' : 'Épingler aux favoris', i: 'epingle', f: () => basculerFavori(menu.l) },
              { t: menu.l.masque ? 'Réafficher' : 'Masquer du catalogue', i: menu.l.masque ? 'oeil' : 'oeilBarre', f: () => basculerMasque(menu.l) },
              ...(menu.l.manuel
                ? [
                    {
                      t: 'Retirer ce logiciel ajouté',
                      i: 'poubelle',
                      f: async () => {
                        maj({ scan: await api('retirer-logiciel', menu.l.id) })
                      }
                    }
                  ]
                : [])
            ].map((o) => (
              <button
                key={o.t}
                className="border-0 bg-transparent flex items-center gap-2 text-[14px] rounded-xl px-3 py-2 text-left"
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--piste)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                onClick={() => {
                  setMenu(null)
                  o.f()
                }}
              >
                <Icone nom={o.i} taille={15} /> {o.t}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{ajout && <AjoutLogiciel fermer={() => setAjout(false)} />}</AnimatePresence>
    </section>
  )
}

function AjoutLogiciel({ fermer }: { fermer: () => void }) {
  const cats = useMagasin((e) => e.scan?.categories ?? VIDE)
  const sel = useMagasin((e) => e.categorie)
  const [exe, setExe] = useState('')
  const [nom, setNom] = useState('')
  const [cat, setCat] = useState(sel)

  async function choisir() {
    const f = await api('choisir-fichier', { titre: 'Choisis le programme (.exe)', filtres: [{ name: 'Programmes', extensions: ['exe'] }] })
    if (f?.[0]) {
      setExe(f[0])
      if (!nom) setNom(f[0].split('\\').pop()!.replace(/\.exe$/i, ''))
    }
  }

  async function valider() {
    try {
      const r = await api('ajouter-logiciel', { nom, exe, categorie: cat })
      maj({ scan: r, categorie: cat })
      jouer('succes')
      toast(`${nom} ajouté`, 'succes')
      fermer()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }

  return (
    <Modale titre="Ajouter un logiciel" fermer={fermer}>
      <button className="btn-verre souleve h-11 px-4 text-[14px] flex items-center gap-2 justify-center" onClick={choisir}>
        <Icone nom="fichier" taille={16} /> {exe ? exe.split('\\').pop() : 'Choisir un fichier .exe'}
      </button>
      <input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom affiché" aria-label="Nom" />
      <select className="champ" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie">
        {cats.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nom}
          </option>
        ))}
      </select>
      <button className="btn-noir souleve h-11 text-[14px]" disabled={!exe || !nom} style={{ opacity: exe && nom ? 1 : 0.4 }} onClick={valider}>
        Ajouter
      </button>
    </Modale>
  )
}
