// Menu Démarrer de WorkOS : remplace celui de Windows (touche Windows ou logo de la barre du bas).
// Recherche instantanée dans toutes tes applis, épinglées (clic droit pour épingler), fichiers récents, alimentation.

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone, LogoWorkOS } from './Icone'
import { api, ecouter, initiales } from '../lib/api'
import { jouer } from '../lib/sons'
import { useMagasin } from '../lib/store'

interface App {
  id: string
  nom: string
  icone?: string
  exe?: string
  distraction?: string | null
}

/** Petite pastille rouge sur une appli de distraction (jeu, Netflix, TikTok…). */
function Distraction({ a }: { a: App }) {
  if (!a.distraction) return null
  return (
    <span className="text-[10.5px] font-semibold rounded-full px-2 py-[1px] flex-none" style={{ background: 'rgba(232,54,79,.14)', color: '#E8364F' }} title={`Distraction : ${a.distraction}. WorkOS te demandera de retourner travailler.`}>
      Distraction
    </span>
  )
}

function normaliser(t: string) {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

function IconeApp({ a, taille = 40 }: { a: App; taille?: number }) {
  return (
    <span className="flex items-center justify-center flex-none" style={{ width: taille, height: taille }}>
      {a.icone ? <img src={a.icone} alt="" style={{ width: taille, height: taille, objectFit: 'contain' }} draggable={false} /> : <span className="w-full h-full rounded-xl flex items-center justify-center text-[13px] font-bold text-white" style={{ background: 'linear-gradient(150deg, #4F7CFF, #8B5CF6)' }}>{initiales(a.nom)}</span>}
    </span>
  )
}

function estAdresse(t: string) {
  return /^https?:\/\//i.test(t) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t)
}

export function Demarrer({ fermer }: { fermer: () => void }) {
  const [applis, setApplis] = useState<App[]>([])
  const [epingles, setEpingles] = useState<string[]>([])
  const [recents, setRecents] = useState<{ nom: string; chemin: string; icone?: string }[]>([])
  const [q, setQ] = useState('')
  const [tout, setTout] = useState(false)
  const [sel, setSel] = useState(0)
  const [menu, setMenu] = useState<{ a: App; x: number; y: number } | null>(null)
  const [confirmer, setConfirmer] = useState<string | null>(null)
  const [dansBarre, setDansBarre] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const prenom = useMagasin((e) => e.reglages.prenom)

  const charger = () => {
    api('demarrer:applis').then((l) => l && setApplis(l))
    api('demarrer:epingles').then((l) => l && setEpingles(l))
    api('demarrer:recents').then((l) => l && setRecents(l))
  }
  useEffect(() => {
    charger()
    return ecouter('flottant:ouvert', () => {
      setQ('')
      setTout(false)
      setSel(0)
      setConfirmer(null)
      setMenu(null)
      charger()
      // comme Windows : la recherche est active tout de suite, on tape le nom de l'appli sans prendre la souris
      setTimeout(() => champ.current?.focus(), 60)
    })
  }, [])

  // la recherche s'active dès l'affichage, et encore quand WorkOS a dû forcer le premier plan
  // (Windows laissait le clavier à l'appli d'avant)
  useEffect(() => {
    const t = setTimeout(() => champ.current?.focus(), 80)
    const off = ecouter('flottant:focus', () => champ.current?.focus())
    return () => (clearTimeout(t), off())
  }, [])

  // Filet de sécurité : si la recherche a perdu le focus (clic ailleurs dans le menu), taper écrit quand même dedans.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (document.activeElement === champ.current) return
      if (e.key === 'Escape') return fermer()
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault()
        champ.current?.focus()
        setQ((x) => x + e.key)
        setSel(0)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [fermer])

  // l'appli du clic droit est-elle déjà épinglée dans la barre du bas ?
  useEffect(() => {
    if (menu) api('dock:est-epinglee', menu.a.id).then((v) => setDansBarre(!!v)).catch(() => setDansBarre(false))
  }, [menu])

  const resultats = useMemo(() => {
    if (!q.trim()) return []
    const n = normaliser(q.trim())
    return applis
      .map((a) => {
        const t = normaliser(a.nom)
        const score = t.startsWith(n) ? 3 : t.split(/\s+/).some((m) => m.startsWith(n)) ? 2 : t.includes(n) ? 1 : 0
        return { a, score }
      })
      .filter((x) => x.score > 0)
      .sort((x, y) => y.score - x.score || x.a.nom.localeCompare(y.a.nom))
      .slice(0, 12)
      .map((x) => x.a)
  }, [q, applis])

  const listeEpingles = useMemo(() => {
    const parId = new Map(applis.map((a) => [a.id, a]))
    const choisis = epingles.map((id) => parId.get(id)).filter(Boolean) as App[]
    // rien d'épinglé : les logiciels de WorkOS d'abord
    return choisis.length ? choisis : applis.filter((a) => a.id.startsWith('wos:')).slice(0, 18)
  }, [applis, epingles])

  async function lancer(a: App) {
    jouer('whoosh')
    fermer()
    await api('demarrer:lancer', a.id).catch(() => {})
  }

  async function epingler(a: App, oui: boolean) {
    setMenu(null)
    jouer('coche')
    setEpingles(await api('demarrer:epingler', a.id, oui))
  }

  async function alimentation(action: string) {
    if (action !== 'verrouiller' && confirmer !== action) return setConfirmer(action)
    jouer('whoosh')
    fermer()
    await api('systeme:alimentation', action)
  }

  const liste = q.trim() ? resultats : null
  /** Ouvre ton navigateur (supervisé ou intégré) ; avec du texte : l'adresse, ou une recherche Google. */
  function internet(texte?: string) {
    jouer('pop')
    fermer()
    const url = !texte ? undefined : estAdresse(texte) ? (/^https?:\/\//i.test(texte) ? texte : 'https://' + texte) : 'https://www.google.com/search?q=' + encodeURIComponent(texte)
    api('dock:internet', url)
  }
  return (
    <div className="h-full flex flex-col" style={{ background: 'color-mix(in srgb, var(--fond) 36%, transparent)' }} onClick={() => setMenu(null)}>
      <div className="p-5 pb-3">
        <div className="demarrer-recherche flex items-center gap-3 px-4 h-12 rounded-full" style={{ background: 'var(--piste)', border: '1px solid var(--verre-bord)' }}>
          <Icone nom="loupe" taille={17} couleur="var(--texte2)" />
          <input
            ref={champ}
            className="flex-1 bg-transparent border-0 outline-none text-[15px]"
            style={{ color: 'var(--texte)' }}
            placeholder="Rechercher une appli, ou sur Internet…"
            value={q}
            onChange={(e) => (setQ(e.target.value), setSel(0))}
            onKeyDown={(e) => {
              if (e.key === 'Escape') fermer()
              if (e.key === 'Enter' && liste && !liste.length && q.trim()) return internet(q.trim())
              if (!liste?.length) return
              if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(liste.length - 1, s + 1)))
              if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(0, s - 1)))
              if (e.key === 'Enter') lancer(liste[sel])
            }}
            aria-label="Rechercher une appli"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-3">
        {liste ? (
          <div className="flex flex-col gap-1">
            {liste.length === 0 && (
              <button className="border-0 rounded-2xl px-3 py-2 flex items-center gap-3 text-left text-[14px] font-medium" style={{ background: 'var(--piste)' }} onClick={() => internet(q.trim())}>
                <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'var(--bouton)' }}>
                  <Icone nom="globe" taille={16} couleur="var(--bouton-texte)" />
                </span>
                <span className="flex-1 truncate">{estAdresse(q.trim()) ? `Ouvrir ${q.trim()}` : `Rechercher « ${q.trim()} » sur Internet`}</span>
                <span className="text-[11px] rounded-md px-2 py-[2px]" style={{ background: 'var(--bouton)', color: 'var(--bouton-texte)' }}>
                  Entrée
                </span>
              </button>
            )}
            {liste.map((a, i) => (
              <button key={a.id} className="border-0 rounded-2xl px-3 py-2 flex items-center gap-3 text-left text-[14px] font-medium" style={{ background: i === sel ? 'var(--piste)' : 'transparent' }} onMouseEnter={() => setSel(i)} onClick={() => lancer(a)} onContextMenu={(e) => (e.preventDefault(), e.stopPropagation(), setMenu({ a, x: e.clientX, y: e.clientY }))}>
                <IconeApp a={a} taille={32} />
                <span className="flex-1 truncate">{a.nom}</span>
                <Distraction a={a} />
                {i === sel && (
                  <span className="text-[11px] rounded-md px-2 py-[2px]" style={{ background: 'var(--bouton)', color: 'var(--bouton-texte)' }}>
                    Entrée
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-1 pt-1 pb-2">
              <h2 className="m-0 text-[15px] font-bold">{tout ? 'Toutes les applis' : 'Épinglées'}</h2>
              <button className="border-0 rounded-full h-8 px-3 text-[12.5px] font-semibold flex items-center gap-1" style={{ background: 'var(--piste)' }} onClick={() => (jouer('tick'), setTout((t) => !t))}>
                {tout ? 'Retour' : 'Toutes les applis'} <Icone nom={tout ? 'gauche' : 'droite'} taille={12} />
              </button>
            </div>
            {tout ? (
              <div className="flex flex-col gap-[2px]">
                {applis.map((a) => (
                  <button key={a.id} className="border-0 rounded-xl px-3 py-[7px] flex items-center gap-3 text-left text-[13.5px] bg-transparent hover:bg-[var(--piste)]" onClick={() => lancer(a)} onContextMenu={(e) => (e.preventDefault(), e.stopPropagation(), setMenu({ a, x: e.clientX, y: e.clientY }))}>
                    <IconeApp a={a} taille={26} />
                    <span className="truncate flex-1">{a.nom}</span>
                    <Distraction a={a} />
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-6 gap-1">
                  {listeEpingles.map((a, i) => (
                    <motion.button
                      key={a.id}
                      className="border-0 rounded-2xl py-3 px-1 flex flex-col items-center gap-2 bg-transparent hover:bg-[var(--piste)]"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: i * 0.015 } }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => lancer(a)}
                      onContextMenu={(e) => (e.preventDefault(), e.stopPropagation(), setMenu({ a, x: e.clientX, y: e.clientY }))}
                    >
                      <span className="relative">
                        <IconeApp a={a} />
                        {a.distraction && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full" style={{ background: '#E8364F', boxShadow: '0 0 0 2px var(--fond)' }} title="Distraction" />}
                      </span>
                      <span className="text-[11.5px] leading-tight text-center line-clamp-2 w-full">{a.nom}</span>
                    </motion.button>
                  ))}
                </div>
                {recents.length > 0 && (
                  <>
                    <h2 className="m-0 text-[15px] font-bold px-1 pt-4 pb-2">Récents</h2>
                    <div className="grid grid-cols-2 gap-1">
                      {recents.map((r) => (
                        <button key={r.chemin} className="border-0 rounded-xl px-3 py-2 flex items-center gap-3 text-left bg-transparent hover:bg-[var(--piste)]" onClick={() => (jouer('whoosh'), fermer(), api('demarrer:ouvrir-fichier', r.chemin))}>
                          {r.icone ? <img src={r.icone} alt="" className="w-7 h-7 object-contain" /> : <Icone nom="fichier" taille={22} />}
                          <span className="text-[13px] truncate">{r.nom}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>

      <div className="flex items-center gap-2 px-5 py-3" style={{ borderTop: '1px solid var(--piste)' }}>
        <button className="border-0 rounded-full h-10 pl-1 pr-4 flex items-center gap-2 bg-transparent hover:bg-[var(--piste)]" onClick={() => (fermer(), api('dock:accueil'))} aria-label="Ouvrir WorkOS">
          <LogoWorkOS taille={32} />
          <span className="text-[13.5px] font-semibold">{prenom || 'WorkOS'}</span>
        </button>
        <button className="border-0 rounded-full h-10 px-4 flex items-center gap-2 text-[13.5px] font-semibold" style={{ background: 'var(--piste)', color: 'var(--texte)' }} onClick={() => internet()} aria-label="Internet" title="Internet ↔ travail (Ctrl+Alt+Espace)">
          <Icone nom="globe" taille={16} couleur="currentColor" /> Internet
        </button>
        <span className="flex-1" />
        <AnimatePresence>
          {confirmer && (
            <motion.span className="text-[12px] font-semibold mr-1" style={{ color: '#E8364F' }} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              Clique encore pour confirmer
            </motion.span>
          )}
        </AnimatePresence>
        {(
          [
            ['verrouiller', 'cadenas', 'Verrouiller'],
            ['veille', 'lune', 'Veille'],
            ['redemarrer', 'rafraichir', 'Redémarrer'],
            ['eteindre', 'alimentation', 'Éteindre']
          ] as const
        ).map(([a, ic, label]) => (
          <button key={a} className="w-10 h-10 rounded-full border-0 flex items-center justify-center p-0" style={{ background: confirmer === a ? '#E8364F' : 'var(--piste)', color: confirmer === a ? '#fff' : 'var(--texte)' }} title={label} aria-label={label} onClick={() => alimentation(a)}>
            <Icone nom={ic} taille={16} couleur="currentColor" />
          </button>
        ))}
      </div>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="menu-verre fixed z-50 p-1 flex flex-col"
            style={{ left: Math.min(menu.x, window.innerWidth - 200), top: Math.min(menu.y, window.innerHeight - 60), width: 190, borderRadius: 14 }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="border-0 bg-transparent rounded-lg text-left px-3 py-2 text-[13px] hover:bg-[var(--piste)]" onClick={() => epingler(menu.a, !epingles.includes(menu.a.id))}>
              {epingles.includes(menu.a.id) ? 'Désépingler' : 'Épingler au menu'}
            </button>
            <button
              className="border-0 bg-transparent rounded-lg text-left px-3 py-2 text-[13px] hover:bg-[var(--piste)]"
              onClick={async () => {
                jouer('coche')
                await api('dock:epingler-demarrer', menu.a.id, menu.a.nom, menu.a.icone, !dansBarre)
                setMenu(null)
              }}
            >
              {dansBarre ? 'Désépingler de la barre des tâches' : 'Épingler à la barre des tâches'}
            </button>
            {menu.a.id !== 'app:internet' && (
              <button
                className="border-0 bg-transparent rounded-lg text-left px-3 py-2 text-[13px] hover:bg-[var(--piste)]"
                style={{ color: menu.a.distraction ? 'var(--texte)' : '#E8364F' }}
                onClick={async () => {
                  jouer('tick')
                  await api('demarrer:distraction', (menu.a.exe || menu.a.nom).toLowerCase(), !menu.a.distraction)
                  setMenu(null)
                  charger()
                }}
              >
                {menu.a.distraction ? 'Ce n’est pas une distraction' : 'C’est une distraction'}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
