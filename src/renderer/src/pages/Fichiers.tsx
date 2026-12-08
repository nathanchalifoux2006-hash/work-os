// Fichiers : l'explorateur de fichiers de WorkOS (accès rapide, lecteurs, aperçus, recherche, actions courantes).

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { annoncerLancement } from '../composants/Lancement'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { toast } from '../lib/store'

interface Element {
  nom: string
  chemin: string
  dossier: boolean
  taille: number
  modifie: number
  ext: string
}

const IMAGES = /\.(png|jpe?g|gif|webp|bmp|tga|tiff?|psd|exr|hdr|svg|ico|heic)$/i
const VIDEOS = /\.(mp4|mov|mkv|avi|webm|m4v)$/i

function taille(o: number) {
  if (o < 1024) return `${o} o`
  if (o < 1024 ** 2) return `${(o / 1024).toFixed(0)} Ko`
  if (o < 1024 ** 3) return `${(o / 1024 ** 2).toFixed(1)} Mo`
  return `${(o / 1024 ** 3).toFixed(1)} Go`
}

function iconeType(e: Element) {
  if (e.dossier) return 'dossier'
  if (IMAGES.test(e.nom)) return 'image'
  if (VIDEOS.test(e.nom)) return 'video'
  if (/\.(mp3|wav|ogg|flac|m4a)$/i.test(e.nom)) return 'note'
  if (/\.(uproject|uefnproject)$/i.test(e.nom)) return 'manette'
  if (/\.(blend|fbx|obj|glb|gltf|ma|mb|max|c4d|usd.?)$/i.test(e.nom)) return 'cube'
  return 'fichier'
}

const apercus = new Map<string, string | null>()

function Apercu({ e, taillePx }: { e: Element; taillePx: number }) {
  const [src, setSrc] = useState<string | null | undefined>(apercus.get(e.chemin))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (e.dossier || src !== undefined) return
    if (!IMAGES.test(e.nom) && !VIDEOS.test(e.nom) && !/\.(blend|pdf)$/i.test(e.nom)) {
      api('fichiers:icone', e.chemin).then((x) => setSrc(x ?? null))
      return
    }
    // aperçu chargé seulement quand la tuile devient visible
    const io = new IntersectionObserver(([v]) => {
      if (!v.isIntersecting) return
      io.disconnect()
      api('fichiers:apercu', e.chemin, 220).then((x) => {
        apercus.set(e.chemin, x)
        setSrc(x)
      })
    })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [e.chemin])
  const grand = !!src && (IMAGES.test(e.nom) || VIDEOS.test(e.nom) || /\.(blend|pdf)$/i.test(e.nom))
  return (
    <div ref={ref} className="flex items-center justify-center rounded-2xl overflow-hidden flex-none" style={{ width: taillePx, height: taillePx * 0.78, background: grand ? 'var(--piste)' : 'transparent' }}>
      {grand ? (
        <img src={src!} alt="" className="w-full h-full object-cover" draggable={false} />
      ) : src && !e.dossier ? (
        <img src={src} alt="" style={{ width: taillePx * 0.36 }} draggable={false} />
      ) : (
        <Icone nom={iconeType(e)} taille={taillePx * 0.42} couleur={e.dossier ? 'var(--accent)' : 'var(--texte2)'} epaisseur={1.5} />
      )}
    </div>
  )
}

export function Fichiers() {
  const [racines, setRacines] = useState<{ rapides: { nom: string; chemin: string; icone: string }[]; lecteurs: { nom: string; chemin: string; total: number; libre: number }[] } | null>(null)
  const [dossier, setDossier] = useState<string>(() => localStorage.getItem('fichiers:dossier') || '')
  const [historique, setHistorique] = useState<string[]>([])
  const [futur, setFutur] = useState<string[]>([])
  const [elements, setElements] = useState<Element[]>([])
  const [erreur, setErreur] = useState('')
  const [selection, setSelection] = useState<string[]>([])
  const [recherche, setRecherche] = useState('')
  const [resultats, setResultats] = useState<Element[] | null>(null)
  const [vue, setVue] = useState<'grille' | 'liste'>(() => (localStorage.getItem('fichiers:vue') as any) || 'grille')
  const [renommer, setRenommer] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; e: Element | null } | null>(null)
  const [pressePapiers, setPressePapiers] = useState<{ chemins: string[]; couper: boolean } | null>(null)
  const [coupDOeil, setCoupDOeil] = useState<Element | null>(null)
  const [chargement, setChargement] = useState(true)

  // recherche demandée depuis la palette de commandes
  useEffect(() => {
    const r = localStorage.getItem('fichiers:recherche')
    if (r && dossier) {
      localStorage.removeItem('fichiers:recherche')
      // après la remise à zéro faite au changement de dossier
      setTimeout(() => {
        setRecherche(r)
        api('fichiers:chercher', dossier, r).then(setResultats)
      }, 80)
    }
  }, [dossier])

  useEffect(() => {
    api('fichiers:racines').then((r) => {
      setRacines(r)
      if (!dossier && r?.rapides[0]) setDossier(r.rapides[1]?.chemin ?? r.rapides[0].chemin)
    })
  }, [])

  const charger = (d = dossier) =>
    api('fichiers:lister', d)
      .finally(() => setChargement(false))
      .then((l) => {
        setElements(l)
        setErreur('')
      })
      .catch((e: Error) => setErreur(e.message.includes('EPERM') || e.message.includes('EACCES') ? 'Accès refusé à ce dossier.' : 'Dossier introuvable.'))

  useEffect(() => {
    if (!dossier) return
    localStorage.setItem('fichiers:dossier', dossier)
    setSelection([])
    setChargement(true)
    setResultats(null)
    setRecherche('')
    charger(dossier)
  }, [dossier])

  function aller(d: string) {
    if (d === dossier) return
    jouer('tick')
    setHistorique((h) => [...h, dossier])
    setFutur([])
    setDossier(d)
  }

  function parent() {
    const p = dossier.replace(/[\\/]+$/, '').split(/[\\/]/).slice(0, -1).join('\\')
    if (p) aller(p.endsWith(':') ? p + '\\' : p)
  }

  async function ouvrir(e: Element) {
    if (e.dossier) return aller(e.chemin)
    jouer('pop')
    const r = await api('fichiers:ouvrir', e.chemin).catch((x: Error) => (toast(x.message, 'erreur'), null))
    if (r?.logiciel) annoncerLancement(r.logiciel)
    else if (r && !r.ok) toast(r.raison, 'erreur')
  }

  async function action(nom: string, e: Element | null) {
    setMenu(null)
    const cibles = e ? (selection.includes(e.chemin) ? selection : [e.chemin]) : selection
    try {
      if (nom === 'ouvrir' && e) ouvrir(e)
      if (nom === 'renommer' && e) setRenommer(e.chemin)
      if (nom === 'copier' || nom === 'couper') {
        setPressePapiers({ chemins: cibles, couper: nom === 'couper' })
        toast(`${cibles.length} élément${cibles.length > 1 ? 's' : ''} ${nom === 'couper' ? 'coupé' : 'copié'}${cibles.length > 1 ? 's' : ''}`, 'info')
      }
      if (nom === 'coller' && pressePapiers) {
        await api('fichiers:coller', pressePapiers.chemins, dossier, pressePapiers.couper)
        if (pressePapiers.couper) setPressePapiers(null)
        jouer('pop')
        charger()
      }
      if (nom === 'corbeille' && cibles.length) {
        await api('fichiers:corbeille', cibles)
        jouer('whoosh')
        toast(`Mis à la corbeille (${cibles.length})`, 'info')
        charger()
      }
      if (nom === 'dossier') {
        const c = await api('fichiers:nouveauDossier', dossier)
        await charger()
        setRenommer(c)
      }
      if (nom === 'chemin' && e) {
        await navigator.clipboard.writeText(e.chemin)
        toast('Chemin copié', 'succes')
      }
      if (nom === 'explorateur' && e) api('fichiers:explorateur', e.chemin)
    } catch (x) {
      toast((x as Error).message, 'erreur')
    }
  }

  async function validerRenommage(e: Element, nom: string) {
    setRenommer(null)
    if (!nom || nom === e.nom) return
    try {
      await api('fichiers:renommer', e.chemin, nom)
      charger()
    } catch (x) {
      toast((x as Error).message, 'erreur')
    }
  }

  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement)?.tagName === 'INPUT') return
      const e = liste.find((x) => x.chemin === selection[selection.length - 1])
      // Barre d'espace : coup d'œil ; flèches gauche / droite pour passer au fichier voisin pendant l'aperçu
      if (ev.key === ' ' && !ev.altKey && !ev.ctrlKey) {
        ev.preventDefault()
        if (coupDOeil) return setCoupDOeil(null)
        if (e && !e.dossier) return (jouer('pop'), setCoupDOeil(e))
        return
      }
      if (coupDOeil) {
        if (ev.key === 'Escape') setCoupDOeil(null)
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          const fichiers = liste.filter((x) => !x.dossier)
          const i = fichiers.findIndex((x) => x.chemin === coupDOeil.chemin)
          const suivant = fichiers[(i + (ev.key === 'ArrowRight' ? 1 : -1) + fichiers.length) % fichiers.length]
          if (suivant) {
            setCoupDOeil(suivant)
            setSelection([suivant.chemin])
          }
        }
        if (ev.key === 'Enter') {
          setCoupDOeil(null)
          ouvrir(coupDOeil)
        }
        return
      }
      if (ev.key === 'Enter' && e) ouvrir(e)
      if (ev.key === 'Delete' && selection.length) action('corbeille', null)
      if (ev.key === 'F2' && e) setRenommer(e.chemin)
      if (ev.key === 'Backspace') parent()
      if (ev.ctrlKey && ev.key.toLowerCase() === 'c' && selection.length) action('copier', null)
      if (ev.ctrlKey && ev.key.toLowerCase() === 'x' && selection.length) action('couper', null)
      if (ev.ctrlKey && ev.key.toLowerCase() === 'v') action('coller', null)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const liste = resultats ?? elements
  const morceaux = useMemo(() => {
    const parties = dossier.split(/[\\/]/).filter(Boolean)
    return parties.map((p, i) => ({ nom: p, chemin: parties.slice(0, i + 1).join('\\') + (i === 0 ? '\\' : '') }))
  }, [dossier])

  return (
    <div className="flex gap-5" style={{ height: 'calc(100vh - 150px)' }} onClick={() => setMenu(null)}>
      <Verre rayon={26} className="p-4 flex flex-col gap-1 overflow-y-auto flex-none" style={{ width: 240 }}>
        <span className="text-[12px] font-semibold px-2 pb-1" style={{ color: 'var(--texte2)' }}>
          Accès rapide
        </span>
        {racines?.rapides.map((r) => (
          <button key={r.chemin} className="border-0 rounded-xl px-3 py-2 flex items-center gap-2 text-[14px] text-left" style={{ background: dossier === r.chemin ? 'var(--piste)' : 'transparent', fontWeight: dossier === r.chemin ? 600 : 500 }} onClick={() => aller(r.chemin)}>
            <Icone nom={r.icone} taille={16} couleur="var(--accent)" /> {r.nom}
          </button>
        ))}
        <span className="text-[12px] font-semibold px-2 pt-3 pb-1" style={{ color: 'var(--texte2)' }}>
          Lecteurs
        </span>
        {racines?.lecteurs.map((l) => (
          <button key={l.chemin} className="border-0 rounded-xl px-3 py-2 flex flex-col gap-1 text-[13px] text-left" style={{ background: dossier.startsWith(l.chemin) ? 'var(--piste)' : 'transparent' }} onClick={() => aller(l.chemin)}>
            <span className="flex items-center gap-2 font-medium">
              <Icone nom="archive" taille={15} /> {l.nom}
            </span>
            {l.total > 0 && (
              <>
                <span className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
                  <span className="block h-full rounded-full" style={{ width: `${((l.total - l.libre) / l.total) * 100}%`, background: l.libre / l.total < 0.1 ? '#E8364F' : 'var(--accent)' }} />
                </span>
                <span className="text-[11px]" style={{ color: 'var(--texte2)' }}>
                  {taille(l.libre)} libres sur {taille(l.total)}
                </span>
              </>
            )}
          </button>
        ))}
      </Verre>

      <Verre rayon={26} className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center gap-2 p-3 flex-wrap">
          <button className="btn-verre w-9 h-9 flex items-center justify-center p-0" aria-label="Précédent" disabled={!historique.length} onClick={() => { const p = historique[historique.length - 1]; if (p) { setHistorique((h) => h.slice(0, -1)); setFutur((f) => [dossier, ...f]); setDossier(p) } }}>
            <Icone nom="retour" taille={15} />
          </button>
          <button className="btn-verre w-9 h-9 flex items-center justify-center p-0" aria-label="Suivant" disabled={!futur.length} onClick={() => { const n = futur[0]; if (n) { setFutur((f) => f.slice(1)); setHistorique((h) => [...h, dossier]); setDossier(n) } }}>
            <Icone nom="avance" taille={15} />
          </button>
          <button className="btn-verre h-9 px-3 text-[12px] flex items-center gap-1" onClick={parent} title="Dossier parent (Retour arrière)">
            ↑ Dossier parent
          </button>
          <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto text-[13px]">
            {morceaux.map((m, i) => (
              <span key={m.chemin} className="flex items-center gap-1 flex-none">
                {i > 0 && <Icone nom="avance" taille={12} couleur="var(--texte2)" />}
                <button className="border-0 bg-transparent rounded-lg px-2 py-1 font-medium" onClick={() => aller(m.chemin)}>
                  {m.nom}
                </button>
              </span>
            ))}
          </div>
          <form
            className="champ flex items-center gap-2 py-1.5"
            style={{ borderRadius: 999 }}
            onSubmit={async (ev) => {
              ev.preventDefault()
              if (!recherche.trim()) return setResultats(null)
              toast('Recherche…', 'info')
              setResultats(await api('fichiers:chercher', dossier, recherche.trim()))
            }}
          >
            <Icone nom="loupe" taille={14} couleur="var(--texte2)" />
            <input className="bg-transparent border-0 outline-none text-[13px] w-44" style={{ color: 'var(--texte)' }} value={recherche} onChange={(e) => (setRecherche(e.target.value), !e.target.value && setResultats(null))} placeholder="Chercher ici et dessous" aria-label="Chercher des fichiers" />
          </form>
          <button className="btn-verre w-9 h-9 flex items-center justify-center p-0" title={vue === 'grille' ? 'Vue en liste' : 'Vue en grille'} aria-label="Changer de vue" onClick={() => { const v = vue === 'grille' ? 'liste' : 'grille'; setVue(v); localStorage.setItem('fichiers:vue', v) }}>
            <Icone nom={vue === 'grille' ? 'glisser' : 'calques'} taille={15} />
          </button>
          <button className="btn-noir souleve h-9 px-3 text-[12px] flex items-center gap-1" onClick={() => action('dossier', null)}>
            <Icone nom="plus" taille={13} couleur="currentColor" /> Dossier
          </button>
        </div>

        <div
          className="flex-1 overflow-y-auto px-3 pb-3"
          onContextMenu={(ev) => {
            if ((ev.target as HTMLElement).closest('[data-element]')) return
            ev.preventDefault()
            setMenu({ x: ev.clientX, y: ev.clientY, e: null })
          }}
          onClick={(ev) => !(ev.target as HTMLElement).closest('[data-element]') && setSelection([])}
        >
          {erreur && <div className="p-6 text-[14px]" style={{ color: '#C2334D' }}>{erreur}</div>}
          {!erreur && chargement && liste.length === 0 && (
            <div className="grid gap-4 p-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(124px, 1fr))' }} aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <div key={i} className="flex flex-col items-center gap-2" style={{ animationDelay: i * 40 + 'ms' }}>
                  <div className="squelette rounded-2xl" style={{ width: 112, height: 86, animationDelay: i * 40 + 'ms' }} />
                  <div className="squelette rounded-md" style={{ width: 70, height: 10, animationDelay: i * 40 + 'ms' }} />
                </div>
              ))}
            </div>
          )}
          {!erreur && !chargement && liste.length === 0 && <div className="p-6 text-[14px]" style={{ color: 'var(--texte2)' }}>{resultats ? 'Aucun résultat.' : 'Dossier vide.'}</div>}
          <div className={vue === 'grille' ? 'grid gap-2' : 'flex flex-col'} style={vue === 'grille' ? { gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))' } : undefined}>
            {liste.map((e) => {
              const choisi = selection.includes(e.chemin)
              return (
                <div
                  key={e.chemin}
                  data-element
                  draggable
                  onDragStart={(ev) => {
                    ev.preventDefault()
                    window.workos.glisserFichier?.(e.chemin)
                  }}
                  className={vue === 'grille' ? 'rounded-2xl p-2 flex flex-col items-center gap-1 cursor-default' : 'rounded-xl px-2 py-1.5 flex items-center gap-3 cursor-default'}
                  style={{ background: choisi ? 'rgba(79,124,255,.16)' : 'transparent', outline: choisi ? '1px solid rgba(79,124,255,.45)' : 'none' }}
                  onClick={(ev) => setSelection((s) => (ev.ctrlKey ? (s.includes(e.chemin) ? s.filter((x) => x !== e.chemin) : [...s, e.chemin]) : [e.chemin]))}
                  onDoubleClick={() => ouvrir(e)}
                  onContextMenu={(ev) => {
                    ev.preventDefault()
                    if (!selection.includes(e.chemin)) setSelection([e.chemin])
                    setMenu({ x: ev.clientX, y: ev.clientY, e })
                  }}
                  title={e.chemin}
                >
                  <Apercu e={e} taillePx={vue === 'grille' ? 112 : 34} />
                  {renommer === e.chemin ? (
                    <input
                      autoFocus
                      defaultValue={e.nom}
                      className="champ text-[12px] py-1 w-full"
                      onFocus={(ev) => ev.target.setSelectionRange(0, e.dossier ? e.nom.length : e.nom.length - e.ext.length)}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter') validerRenommage(e, (ev.target as HTMLInputElement).value.trim())
                        if (ev.key === 'Escape') setRenommer(null)
                      }}
                      onBlur={(ev) => validerRenommage(e, ev.target.value.trim())}
                    />
                  ) : (
                    <span className={vue === 'grille' ? 'text-[12px] text-center leading-tight w-full break-words line-clamp-2' : 'text-[13px] flex-1 truncate'}>{e.nom}</span>
                  )}
                  {vue === 'liste' && (
                    <>
                      <span className="text-[12px] w-24 text-right" style={{ color: 'var(--texte2)' }}>{e.dossier ? '' : taille(e.taille)}</span>
                      <span className="text-[12px] w-36 text-right" style={{ color: 'var(--texte2)' }}>{new Date(e.modifie).toLocaleString('fr-CA', { dateStyle: 'short', timeStyle: 'short' })}</span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        <div className="px-4 py-2 text-[12px] flex justify-between" style={{ color: 'var(--texte2)', borderTop: '1px solid var(--piste)' }}>
          <span>
            {liste.length} élément{liste.length > 1 ? 's' : ''}
            {selection.length > 0 && ` · ${selection.length} sélectionné${selection.length > 1 ? 's' : ''}`}
          </span>
          <span>Espace coup d’œil · Glisse un fichier vers un logiciel pour l’y déposer · F2 renommer · Suppr corbeille</span>
        </div>
      </Verre>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="verre fixed z-[90] p-2 flex flex-col gap-0.5 min-w-[220px]"
            style={{ left: Math.min(menu.x, window.innerWidth - 240), top: Math.min(menu.y, window.innerHeight - 320), borderRadius: 16, background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))', backdropFilter: 'blur(24px) saturate(180%)' }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            onClick={(ev) => ev.stopPropagation()}
          >
            {(menu.e
              ? [
                  ['ouvrir', 'Ouvrir', 'lecture'],
                  ['renommer', 'Renommer (F2)', 'crayon'],
                  ['copier', 'Copier (Ctrl+C)', 'fichier'],
                  ['couper', 'Couper (Ctrl+X)', 'fichier'],
                  ['chemin', 'Copier le chemin', 'code'],
                  ['explorateur', 'Afficher dans l’Explorateur Windows', 'dossier'],
                  ['corbeille', 'Mettre à la corbeille (Suppr)', 'poubelle']
                ]
              : [
                  ['dossier', 'Nouveau dossier', 'plus'],
                  ...(pressePapiers ? [['coller', 'Coller (Ctrl+V)', 'archive']] : [])
                ]
            ).map(([id, nom, ic]) => (
              <button key={id} className="border-0 bg-transparent rounded-xl px-3 py-2 text-[13px] text-left flex items-center gap-2" style={{ color: id === 'corbeille' ? '#C2334D' : undefined }} onMouseEnter={(ev) => (ev.currentTarget.style.background = 'var(--piste)')} onMouseLeave={(ev) => (ev.currentTarget.style.background = 'transparent')} onClick={() => action(id, menu.e)}>
                <Icone nom={ic} taille={14} /> {nom}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{coupDOeil && <CoupDOeil key="coup" e={coupDOeil} fermer={() => setCoupDOeil(null)} ouvrir={() => (setCoupDOeil(null), ouvrir(coupDOeil))} />}</AnimatePresence>
    </div>
  )
}

const TEXTES = /\.(txt|md|json|jsonc|ini|cfg|log|csv|xml|yml|yaml|js|ts|tsx|jsx|py|cs|cpp|c|h|hpp|lua|glsl|hlsl|usf|ush|html|css|bat|ps1|sh|toml)$/i

/** Coup d'œil (comme Quick Look sur Mac) : barre d'espace sur un fichier pour le voir en grand sans l'ouvrir. */
function CoupDOeil({ e, fermer, ouvrir }: { e: Element; fermer: () => void; ouvrir: () => void }) {
  const [image, setImage] = useState<string | null | undefined>(undefined)
  const [texte, setTexte] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    setImage(undefined)
    setTexte(undefined)
    if (TEXTES.test(e.nom)) api('fichiers:texte', e.chemin).then(setTexte).catch(() => setTexte(null))
    else api('fichiers:apercu', e.chemin, 1400).then(setImage).catch(() => setImage(null))
  }, [e.chemin])
  const visuel = image && (IMAGES.test(e.nom) || VIDEOS.test(e.nom) || /\.(pdf|blend)$/i.test(e.nom))
  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center"
      style={{ background: 'rgba(15,20,36,.22)', backdropFilter: 'blur(10px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      onMouseDown={(ev) => ev.target === ev.currentTarget && fermer()}
    >
      <motion.div
        className="flex flex-col overflow-hidden"
        style={{ width: 'min(1100px, 86vw)', height: 'min(760px, 82vh)', borderRadius: 26, background: 'color-mix(in srgb, var(--fond) 88%, transparent)', border: '1px solid var(--verre-bord)', boxShadow: '0 40px 100px -30px rgba(0,0,0,.45)' }}
        initial={{ scale: 0.9, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 30 } }}
        exit={{ scale: 0.95, opacity: 0, transition: { duration: 0.14 } }}
        role="dialog"
        aria-label={`Coup d’œil : ${e.nom}`}
      >
        <div className="flex items-center gap-3 px-5 h-14 flex-none" style={{ borderBottom: '1px solid var(--piste)' }}>
          <Icone nom={iconeType(e)} taille={18} couleur="var(--accent)" />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold truncate">{e.nom}</div>
            <div className="text-[11.5px]" style={{ color: 'var(--texte2)' }}>
              {e.dossier ? 'Dossier' : taille(e.taille)} · modifié le {new Date(e.modifie).toLocaleString('fr-CA', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          </div>
          <button className="btn-noir h-9 px-4 text-[13px]" onClick={ouvrir}>
            Ouvrir
          </button>
          <button className="w-9 h-9 rounded-full border-0 flex items-center justify-center" style={{ background: 'var(--piste)' }} onClick={fermer} aria-label="Fermer" title="Fermer (Espace ou Échap)">
            <Icone nom="fermer" taille={15} />
          </button>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-center p-6">
          {texte !== undefined && texte !== null ? (
            <pre className="m-0 w-full h-full overflow-auto text-[12.5px] leading-relaxed p-5 rounded-2xl" style={{ background: 'var(--piste)', fontFamily: 'Cascadia Code, Consolas, monospace', userSelect: 'text', whiteSpace: 'pre-wrap' }}>
              {texte}
            </pre>
          ) : visuel ? (
            <motion.img src={image!} alt="" className="max-w-full max-h-full rounded-xl" style={{ objectFit: 'contain', boxShadow: '0 20px 50px -20px rgba(0,0,0,.35)' }} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} draggable={false} />
          ) : image === undefined && texte === undefined ? (
            <div className="squelette w-[60%] h-[70%] rounded-2xl" />
          ) : (
            <div className="flex flex-col items-center gap-3" style={{ color: 'var(--texte2)' }}>
              {image ? <img src={image} alt="" style={{ width: 96 }} draggable={false} /> : <Icone nom={iconeType(e)} taille={96} epaisseur={1.2} couleur="var(--texte2)" />}
              <span className="text-[13px]">Pas d’aperçu pour ce type de fichier. Entrée pour l’ouvrir.</span>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
