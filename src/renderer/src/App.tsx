import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Fond } from './composants/Fond'
import { Intro } from './composants/Intro'
import { BarreHaut } from './composants/BarreHaut'
import { EcranObjectif } from './composants/Objectif'
import { CreationMotDePasse, DemandeMotDePasse } from './composants/MotDePasse'
import { Quitter } from './composants/Quitter'
import { Accueil } from './pages/Accueil'
import { Pages } from './pages/Pages'
import { Superpositions } from './composants/Superpositions'
import { FenetreInstallation } from './composants/Installation'
import { definirFichiersAmbiance, restaurer as restaurerAmbiance } from './lib/ambiance'
import { Icone } from './composants/Icone'
import { Navigateur } from './pages/Navigateur'
import { PanneauxLateraux } from './composants/PanneauLateral'
import { EcranLancement } from './composants/Lancement'
import { api, dansPlage, ecouter } from './lib/api'
import { definirSonsPersos, jouer, reglerSons } from './lib/sons'
import { demanderJeton, lire, maj, ouvrirNavigateur, useMagasin, toast as afficherToast } from './lib/store'

type Etape = 'chargement' | 'intro' | 'mdp' | 'objectif' | 'app'

function useNavigationClavier() {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
      const a = document.activeElement as HTMLElement | null
      if (!a || a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') return
      const elems = [...document.querySelectorAll<HTMLElement>('[data-nav]')].filter((x) => x.offsetParent)
      if (!elems.length) return
      if (!a.hasAttribute('data-nav')) {
        elems[0].focus()
        e.preventDefault()
        return
      }
      const r = a.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      let meilleur: HTMLElement | null = null
      let dmin = Infinity
      for (const x of elems) {
        if (x === a) continue
        const q = x.getBoundingClientRect()
        const dx = q.left + q.width / 2 - cx
        const dy = q.top + q.height / 2 - cy
        const ok = e.key === 'ArrowRight' ? dx > 5 : e.key === 'ArrowLeft' ? dx < -5 : e.key === 'ArrowDown' ? dy > 5 : dy < -5
        if (!ok) continue
        const d = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? Math.abs(dx) + Math.abs(dy) * 3 : Math.abs(dy) + Math.abs(dx) * 3
        if (d < dmin) {
          dmin = d
          meilleur = x
        }
      }
      if (meilleur) {
        e.preventDefault()
        meilleur.focus()
        meilleur.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        jouer('tick')
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
}

/** Allège les effets de verre si l'affichage rame (PC très sollicité, ex. Unreal en compilation). */
function useAllegementAuto() {
  useEffect(() => {
    let frames = 0
    let debut = performance.now()
    let lentes = 0
    let id = 0
    const boucle = (t: number) => {
      frames++
      if (t - debut >= 2000) {
        const fps = (frames * 1000) / (t - debut)
        if (!document.hidden) {
          lentes = fps < 40 ? lentes + 1 : Math.max(0, lentes - 1)
          document.documentElement.classList.toggle('leger', lentes >= 2)
        }
        frames = 0
        debut = t
      }
      id = requestAnimationFrame(boucle)
    }
    id = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(id)
  }, [])
}

export function App() {
  const [etape, setEtape] = useState<Etape>('chargement')
  const [objectifOuvert, setObjectifOuvert] = useState(false)
  const [quitter, setQuitter] = useState<string | null>(null)
  const [forceNuit, setForceNuit] = useState<boolean | null>(null)
  const onglet = useMagasin((e) => e.onglet)
  const reglages = useMagasin((e) => e.reglages)
  const sombre = useMagasin((e) => e.sombre)
  const toast = useMagasin((e) => e.toast)
  const defini = useMagasin((e) => e.mdp.defini)
  const modeDev = useMagasin((e) => e.modeDev)
  const objectifTexte = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const tick = useRef(0)

  useNavigationClavier()
  useAllegementAuto()

  // Chargement initial + écoute du processus principal
  useEffect(() => {
    api('init').then((i) => {
      if (!i) return
      maj({ pret: true, etat: i.etat, reglages: i.reglages, theme: i.theme, mdp: i.mdp, modeDev: i.modeDev, verrouillage: i.verrouillage, scan: i.scan, dernierObjectif: i.dernierObjectif })
      setEtape(i.reglages?.demarrage?.animation === false ? 'mdp' : 'intro')
    })
    api('sons:liste').then((s) => {
      if (!s) return
      definirSonsPersos(s.ui)
      definirFichiersAmbiance(s.ambiance)
      restaurerAmbiance()
    })
    const off = [
      ecouter('etat', (e) => maj({ etat: e })),
      ecouter('scan', (s) => maj({ scan: s })),
      ecouter('ouvrir-web', (u: string) => ouvrirNavigateur(u)),
      ecouter('aller', (o) => maj({ onglet: o })),
      ecouter('pomodoro-fin', () => jouer('cloche')),
      ecouter('reglages', (r) => maj({ reglages: r })),
      ecouter('ouverts', (o) => maj({ ouverts: o })),
      ecouter('kiosque-ferme', (d) => afficherToast(`${d.exe} a été fermé (${d.raison}). Reste concentré !`, 'info')),
      ecouter('installation', (d) =>
        maj((e) => ({ installations: { ...e.installations, [d.id]: { ...e.installations[d.id], ...d, pourcent: d.pourcent ?? e.installations[d.id]?.pourcent } } }))
      )
    ]
    return () => off.forEach((f) => f())
  }, [])

  // Après l'intro : mot de passe (premier lancement) puis objectif.
  useEffect(() => {
    if (etape === 'mdp' && defini) setEtape('objectif')
    if (etape === 'objectif') {
      const e = lire()
      if (e.etat?.session || e.reglages?.demarrage?.objectif === false) setEtape('app')
    }
  }, [etape, defini])

  // Sons
  useEffect(() => {
    reglerSons(reglages.sons?.volumeInterface ?? 0.35, !!reglages.sons?.muet)
  }, [reglages.sons])

  // Thème clair / sombre (« verre fumé ») et mode nuit selon l'heure
  useEffect(() => {
    const appliquer = () => {
      const t = reglages.theme ?? { mode: 'auto' }
      const theme = lire().theme
      const palette = theme?.palettes?.[reglages.palette ?? 'verre'] ?? theme?.palettes?.verre
      const s = !!palette?.sombre || t.mode === 'sombre' || (t.mode === 'auto' && dansPlage(t.sombreDebut ?? '20:00', t.sombreFin ?? '07:00'))
      document.documentElement.classList.toggle('sombre', s)
      const r = document.documentElement.style
      // Thème de couleur choisi (palette) ; en mode sombre automatique, les couleurs sombres de theme.json
      const taches: string[] | undefined = palette?.sombre || !s ? palette?.taches : theme?.sombre?.taches && Object.values(theme.sombre.taches)
      if (taches) ['--bleu', '--rose', '--peche', '--menthe'].forEach((v, i) => r.setProperty(v, taches[i]))
      if (palette && (palette.sombre || !s)) r.setProperty('--fond', palette.fond)
      else r.removeProperty('--fond')
      if (palette?.accent) r.setProperty('--accent', palette.accent)
      const n = reglages.nuit ?? {}
      const nuitAuto = n.actif !== false && dansPlage(n.debut ?? '21:00', reglages.theme?.sombreFin ?? '07:00')
      const nuit = forceNuit ?? nuitAuto
      r.setProperty('--chaleur', nuit ? String(n.intensite ?? 0.35) : '0')
      document.documentElement.classList.toggle('reduit', !!reglages.animationsReduites)
      maj((e) => ({ sombre: s, etat: e.etat ? { ...e.etat, nuitActive: nuit } : e.etat }))
      api('nuit:etat', nuit).catch(() => {})
    }
    appliquer()
    clearInterval(tick.current)
    tick.current = window.setInterval(appliquer, 60_000)
    return () => clearInterval(tick.current)
  }, [reglages, forceNuit])

  // Échap : retour à l'accueil
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || lire().demandeMdp) return
      const a = document.activeElement as HTMLElement
      if (a?.tagName === 'INPUT') return
      if (lire().onglet !== 'accueil') maj({ onglet: 'accueil' })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  async function demanderQuitter() {
    const j = await demanderJeton('Entre ton mot de passe pour quitter WorkOS.', true)
    if (j) setQuitter(j)
  }

  async function ouvrirReglages() {
    const j = await demanderJeton('Entre ton mot de passe pour ouvrir les réglages.')
    if (j) maj({ onglet: 'reglages' })
  }

  return (
    <>
      <Fond />
      <div className="filtre-nuit" aria-hidden />

      {etape !== 'chargement' && (
        <div className="relative h-full overflow-y-auto overflow-x-hidden" id="defilement">
          <div className="relative mx-auto flex flex-col gap-7 box-border" style={{ maxWidth: 1360, padding: '20px 40px 110px' }}>
            <div className="sticky top-3 z-40">
              <BarreHaut quitter={demanderQuitter} ouvrirReglages={ouvrirReglages} basculerNuit={() => (jouer('pop'), setForceNuit((f) => !(f ?? lire().etat?.nuitActive)))} />
            </div>
            {onglet !== 'accueil' && objectifTexte && (
              <button className="self-start -mt-3 border-0 bg-transparent p-0 flex items-center gap-2 text-[14px]" style={{ color: 'var(--texte2)' }} onClick={() => setObjectifOuvert(true)} title="Changer l’objectif">
                <Icone nom="cible" taille={14} /> Objectif : <b style={{ color: 'var(--texte)' }}>{objectifTexte}</b>
              </button>
            )}
            <AnimatePresence mode="wait">
              <motion.div key={onglet} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                {onglet === 'accueil' ? <Accueil changerObjectif={() => setObjectifOuvert(true)} /> : <Pages onglet={onglet} />}
              </motion.div>
            </AnimatePresence>
            <Navigateur visible={onglet === 'navigateur'} />
          </div>
        </div>
      )}

      {etape === 'app' && <Superpositions />}

      <AnimatePresence>{etape === 'intro' && <Intro key="intro" fin={() => setEtape('mdp')} />}</AnimatePresence>
      <AnimatePresence>{etape === 'mdp' && !defini && <CreationMotDePasse key="creation" peutReporter={modeDev} fin={() => setEtape('objectif')} />}</AnimatePresence>
      <AnimatePresence>
        {(etape === 'objectif' || objectifOuvert) && (
          <EcranObjectif
            key="objectif"
            modification={objectifOuvert}
            fin={() => {
              setObjectifOuvert(false)
              setEtape('app')
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{quitter && <Quitter key="quitter" jeton={quitter} fermer={() => setQuitter(null)} />}</AnimatePresence>
      <PanneauxLateraux />
      <EcranLancement />
      <FenetreInstallation />
      <DemandeMotDePasse />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="verre fixed z-[120] left-1/2 bottom-8 px-5 py-3 text-[14px] font-medium flex items-center gap-2"
            style={{ borderRadius: 999, x: '-50%', background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))' }}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            role="status"
          >
            <span className="w-2 h-2 rounded-full" style={{ background: toast.type === 'erreur' ? '#E8364F' : toast.type === 'succes' ? '#10B981' : '#2F6BFF' }} />
            {toast.texte}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
