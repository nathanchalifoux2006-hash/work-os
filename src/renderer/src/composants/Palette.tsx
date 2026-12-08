// Palette de commandes (comme Flow Launcher / PowerToys Run) : Alt+Espace partout, ou Ctrl+K dans WorkOS.
// Tape quelques lettres : logiciels, projets, onglets, sites de formation, actions. Entrée pour lancer.

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone } from './Icone'
import { IconeLogiciel, lancer } from './Tuile'
import { api, ecouter } from '../lib/api'
import { jouer } from '../lib/sons'
import { lire, maj, ouvrirNavigateur, ouvrirPanneau } from '../lib/store'
import { lancerProjet, useProjets } from '../lib/projets'
import { couleurDe } from '../accueil/Categories'
import type { LogicielDetecte } from '../../../shared/types'

interface Resultat {
  id: string
  titre: string
  sous: string
  icone?: string
  logiciel?: LogicielDetecte
  action: () => void
}

function norm(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Score de correspondance : début de mot > contenu > lettres dans l'ordre. 0 = pas de correspondance. */
export function score(texte: string, q: string): number {
  const t = norm(texte)
  const r = norm(q.trim())
  if (!r) return 1
  if (t.startsWith(r)) return 100 - t.length / 100
  if (t.split(/[\s\-_/().]+/).some((m) => m.startsWith(r))) return 80
  if (t.includes(r)) return 60
  let i = 0
  for (const c of t) if (c === r[i]) i++
  return i === r.length ? 30 : 0
}

export function Palette() {
  const [ouvert, setOuvert] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [formations, setFormations] = useState<{ id: string; nom: string; url: string }[]>([])
  const projets = useProjets()
  const champ = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const ouvrir = () => {
      setQ('')
      setSel(0)
      setOuvert(true)
      jouer('whoosh')
      setTimeout(() => champ.current?.focus(), 30)
    }
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.altKey && e.key === ' ')) {
        e.preventDefault()
        ouvrir()
      } else if (e.key === 'Escape') setOuvert(false)
    }
    window.addEventListener('keydown', k)
    const off = ecouter('palette', ouvrir)
    api('config', 'sites').then((c) => setFormations(c?.formation ?? []))
    return () => {
      window.removeEventListener('keydown', k)
      off()
    }
  }, [])

  const resultats = useMemo<Resultat[]>(() => {
    if (!ouvert) return []
    const scan = lire().scan
    const fermer = () => setOuvert(false)
    const onglet = (o: any, nom: string, ic: string): Resultat => ({ id: 'o-' + o, titre: nom, sous: 'Aller à l’onglet', icone: ic, action: () => (fermer(), maj({ onglet: o })) })
    const actions: Resultat[] = [
      onglet('accueil', 'Accueil', 'maison'),
      onglet('projets', 'Projets', 'dossier'),
      onglet('fichiers', 'Fichiers', 'dossier'),
      onglet('stats', 'Stats', 'stats'),
      onglet('tutos', 'Tutos', 'youtube'),
      onglet('navigateur', 'Navigateur', 'globe'),
      { id: 'a-pomo', titre: 'Démarrer un pomodoro', sous: 'Action', icone: 'horloge', action: () => (fermer(), api('pomo:demarrer')) },
      { id: 'a-pause', titre: 'Mettre le pomodoro en pause', sous: 'Action', icone: 'pause', action: () => (fermer(), api('pomo:pause')) },
      { id: 'a-musique', titre: 'Musique', sous: 'Ouvrir le panneau', icone: 'note', action: () => (fermer(), ouvrirPanneau('musique')) },
      { id: 'a-messages', titre: 'Messages', sous: 'Ouvrir le panneau', icone: 'message', action: () => (fermer(), ouvrirPanneau('messages')) },
      { id: 'a-verrou', titre: 'Verrouiller l’écran', sous: 'Windows', icone: 'cadenas', action: () => (fermer(), api('systeme:alimentation', 'verrouiller')) },
      ...q.trim().length > 1 ? [{ id: 'a-fichiers', titre: `Chercher « ${q.trim()} » dans Fichiers`, sous: 'Fichiers', icone: 'loupe', action: () => (fermer(), localStorage.setItem('fichiers:recherche', q.trim()), maj({ onglet: 'fichiers' })) }, { id: 'a-tuto', titre: `Chercher le tuto « ${q.trim()} »`, sous: 'YouTube tutos seulement', icone: 'youtube', action: () => (fermer(), ouvrirNavigateur('https://www.youtube.com/results?search_query=' + encodeURIComponent(q.trim()))) }] : []
    ]
    const logiciels: Resultat[] = (scan?.logiciels ?? [])
      .filter((l) => !l.masque && !l.aliasDe)
      .map((l) => ({ id: 'l-' + l.id, titre: l.nom, sous: l.installe ? 'Logiciel' : 'Pas installé', logiciel: l, action: () => (fermer(), l.installe || l.typeCible === 'web' ? lancer(l) : maj({ aInstaller: l.id })) }))
    const proj: Resultat[] = projets.filter((p) => !p.archive).map((p) => ({ id: 'p-' + p.id, titre: p.nom, sous: 'Projet · Lancer', icone: 'dossier', action: () => (fermer(), lancerProjet(p)) }))
    const sites: Resultat[] = formations.map((f) => ({ id: 's-' + f.id, titre: f.nom, sous: 'Site de formation', icone: 'chapeau', action: () => (fermer(), ouvrirNavigateur(f.url)) }))
    const tous = [...logiciels, ...proj, ...actions, ...sites]
    if (!q.trim()) return [...logiciels.filter((r) => r.logiciel?.favori || r.logiciel?.installe).slice(0, 6), ...proj.slice(0, 3), ...actions.slice(0, 6)]
    return tous
      .map((r) => ({ r, s: score(r.titre, q) + (r.logiciel?.installe ? 5 : 0) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 9)
      .map((x) => x.r)
  }, [q, ouvert, projets, formations])

  useEffect(() => setSel(0), [q])

  return (
    <AnimatePresence>
      {ouvert && (
        <motion.div className="fixed inset-0 z-[150] flex justify-center pt-[14vh]" style={{ background: 'rgba(15,20,36,.18)', backdropFilter: 'blur(4px)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && setOuvert(false)}>
          <motion.div
            className="verre flex flex-col overflow-hidden"
            style={{ width: 640, maxWidth: '92vw', height: 'fit-content', borderRadius: 26, background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))', backdropFilter: 'blur(30px) saturate(190%)' }}
            initial={{ y: -14, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: '1px solid var(--piste)' }}>
              <Icone nom="loupe" taille={20} couleur="var(--texte2)" />
              <input
                ref={champ}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOuvert(false)
                  if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(resultats.length - 1, s + 1)))
                  if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(0, s - 1)))
                  if (e.key === 'Enter' && resultats[sel]) (jouer('pop'), resultats[sel].action())
                }}
                placeholder="Lancer un logiciel, un projet, une action…"
                className="flex-1 bg-transparent border-0 outline-none text-[18px]"
                style={{ color: 'var(--texte)' }}
                aria-label="Palette de commandes"
              />
              <span className="text-[11px] rounded-md px-2 py-1" style={{ background: 'var(--piste)', color: 'var(--texte2)' }}>
                Échap
              </span>
            </div>
            <div className="p-2 flex flex-col max-h-[420px] overflow-y-auto">
              {resultats.length === 0 && (
                <span className="px-4 py-6 text-[14px]" style={{ color: 'var(--texte2)' }}>
                  Rien ne correspond.
                </span>
              )}
              {resultats.map((r, i) => (
                <button
                  key={r.id}
                  className="border-0 rounded-2xl px-3 py-2 flex items-center gap-3 text-left"
                  style={{ background: i === sel ? 'var(--piste)' : 'transparent' }}
                  onMouseEnter={() => setSel(i)}
                  onClick={() => (jouer('pop'), r.action())}
                >
                  {r.logiciel ? (
                    <IconeLogiciel l={r.logiciel} couleur={couleurDe(r.logiciel, lire().scan?.categories ?? [])} taille={36} />
                  ) : (
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--piste)' }}>
                      <Icone nom={r.icone ?? 'etincelle'} taille={17} couleur="var(--accent)" />
                    </span>
                  )}
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-semibold truncate">{r.titre}</span>
                    <span className="block text-[12px]" style={{ color: 'var(--texte2)' }}>
                      {r.sous}
                    </span>
                  </span>
                  {i === sel && (
                    <span className="text-[11px] rounded-md px-2 py-1" style={{ background: 'var(--bouton)', color: 'var(--bouton-texte)' }}>
                      Entrée
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
