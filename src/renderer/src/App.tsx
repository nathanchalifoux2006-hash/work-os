import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Fond } from './composants/Fond'
import { Intro } from './composants/Intro'
import { BarreHaut } from './composants/BarreHaut'
import { InfoBulles } from './composants/InfoBulles'
import { Etagere } from './composants/Etagere'
import { ChoixPomodoro } from './composants/ChoixPomodoro'
import { brancherFondEcran } from './lib/fondEcran'
import { brancherInclinaison } from './lib/inclinaison'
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
import { Palette } from './composants/Palette'
import { VerrouSession } from './composants/VerrouSession'
import { api, dansPlage, ecouter } from './lib/api'
import { definirSonsPersos, definirPack, jouer, reglerSons } from './lib/sons'
import { demanderJeton, lire, maj, ouvrirNavigateur, ouvrirPanneau, useMagasin, toast as afficherToast } from './lib/store'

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
/**
 * Allège les effets si l'affichage rame. Mesure la fluidité 2 s toutes les 20 s, seulement quand WorkOS est devant :
 * une mesure permanente (requestAnimationFrame en boucle) forçait l'écran à se redessiner 60 fois par seconde.
 */
/** Met le fond animé en pause après 12 s sans souris ni clavier ; il repart au moindre geste. */
function useRepos() {
  useEffect(() => {
    const racine = document.documentElement
    let minuterie = 0
    const actif = () => {
      racine.classList.remove('au-repos')
      clearTimeout(minuterie)
      minuterie = window.setTimeout(() => racine.classList.add('au-repos'), 12_000)
    }
    const evts = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    evts.forEach((e) => window.addEventListener(e, actif, { passive: true }))
    actif()
    return () => {
      clearTimeout(minuterie)
      evts.forEach((e) => window.removeEventListener(e, actif))
    }
  }, [])
}

function useAllegementAuto() {
  useEffect(() => {
    let lentes = 0
    let id = 0
    const mesurer = () => {
      if (document.hidden || document.documentElement.matches('.en-pause, .au-repos')) return
      let frames = 0
      const debut = performance.now()
      const boucle = (t: number) => {
        frames++
        if (t - debut < 2000) id = requestAnimationFrame(boucle)
        else {
          const fps = (frames * 1000) / (t - debut)
          lentes = fps < 40 ? lentes + 1 : Math.max(0, lentes - 1)
          document.documentElement.classList.toggle('leger', lentes >= 2)
        }
      }
      id = requestAnimationFrame(boucle)
    }
    const t = setInterval(mesurer, 20_000)
    return () => {
      clearInterval(t)
      cancelAnimationFrame(id)
    }
  }, [])
}

export function App() {
  const [etape, setEtape] = useState<Etape>('chargement')
  const [objectifOuvert, setObjectifOuvert] = useState(false)
  const [quitter, setQuitter] = useState<string | null>(null)
  const [verrou, setVerrou] = useState<number>(0)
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
  useRepos()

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
      definirPack(s.pack ?? [], lire().reglages.sons?.style !== 'synthese')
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
      ecouter('premier-plan', (actif: boolean) => document.documentElement.classList.toggle('en-pause', !actif)),
      // X ou Alt+F4 sur la fenêtre : même chemin que le bouton Quitter (verrou, mot de passe, confirmation)
      ecouter('demander-quitter', () => demanderQuitter()),
      ecouter('ouvrir-reglages', () => ouvrirReglages()),
      ecouter('ouvrir-onglet', (o: any) => maj({ onglet: o, panneau: null })),
      ecouter('ouvrir-url', (u: string) => maj({ onglet: 'navigateur', urlNavigateur: u, panneau: null })),
      ecouter('ouvrir-panneau', (p: 'musique' | 'messages') => ouvrirPanneau(p)),
      brancherFondEcran(),
      brancherInclinaison(),
      ecouter('notification', (d: { titre: string; texte: string }) => (jouer('pop'), afficherToast(d.titre + ' · ' + d.texte, 'info'))),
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
      // avec les couleurs chaudes sur tout l'écran (veilleuse), WorkOS n'ajoute pas sa propre teinte par-dessus
      r.setProperty('--chaleur', nuit && n.filtreEcran === false ? String(n.intensite ?? 0.35) : '0')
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
      if (a?.tagName === 'INPUT' || document.querySelector('[role="dialog"]')) return // Échap ferme d'abord la fenêtre ouverte
      if (lire().onglet !== 'accueil') maj({ onglet: 'accueil' })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  async function demanderQuitter() {
    const v = await api('verrou:etat').catch(() => 0)
    if (v) return setVerrou(v)
    const j = await demanderJeton('Entre ton mot de passe pour quitter WorkOS.', true)
    if (j) setQuitter(j)
  }

  // Sens de la transition : la page arrive du côté de l'onglet choisi (comme le glissement entre écrans sur iOS).
  const ORDRE = ['accueil', 'projets', 'stats', 'tutos', 'navigateur', 'reglages']
  const precedent = useRef(onglet)
  const sens = Math.sign(ORDRE.indexOf(onglet) - ORDRE.indexOf(precedent.current)) || 1
  useEffect(() => {
    precedent.current = onglet
  }, [onglet])

  // Réglages : sans mot de passe (seuls les sites autorisés et la sécurité le demandent, dans la page)
  async function ouvrirReglages() {
    maj({ onglet: 'reglages' })
  }

  return (
    <MotionConfig reducedMotion="user">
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
            <AnimatePresence mode="wait" custom={sens}>
              <motion.div
                key={onglet}
                custom={sens}
                variants={{
                  avant: (d: number) => ({ opacity: 0, x: d * 28, scale: 0.992 }),
                  ici: { opacity: 1, x: 0, scale: 1, transition: { type: 'spring', stiffness: 520, damping: 42, mass: 0.8 } },
                  apres: (d: number) => ({ opacity: 0, x: d * -18, transition: { duration: 0.11, ease: [0.4, 0, 1, 1] } })
                }}
                initial="avant"
                animate="ici"
                exit="apres"
              >
                {onglet === 'accueil' ? <Accueil /> : <Pages onglet={onglet} />}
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
      <AnimatePresence>{verrou > 0 && <VerrouSession key="verrou" jusqua={verrou} fermer={() => setVerrou(0)} />}</AnimatePresence>
      <PanneauxLateraux />
      <EcranLancement />
      <Palette />
      <FenetreInstallation />
      <DemandeMotDePasse />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="verre fixed z-[120] left-1/2 bottom-8 pl-2 pr-5 py-2 text-[14px] font-medium flex items-center gap-3"
            style={{ borderRadius: 999, x: '-50%', background: 'linear-gradient(165deg, color-mix(in srgb, var(--fond) 72%, transparent), color-mix(in srgb, var(--fond) 84%, transparent))', backdropFilter: 'blur(30px) saturate(190%)' }}
            initial={{ opacity: 0, y: 26, scale: 0.86 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 460, damping: 30 } }}
            exit={{ opacity: 0, y: 14, scale: 0.94, transition: { duration: 0.16 } }}
            role="status"
          >
            <motion.span
              className="w-7 h-7 rounded-full flex items-center justify-center flex-none text-white"
              style={{ background: toast.type === 'erreur' ? '#E8364F' : toast.type === 'succes' ? '#10B981' : 'var(--accent)' }}
              initial={{ scale: 0.4, rotate: -30 }}
              animate={{ scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 600, damping: 18, delay: 0.06 } }}
            >
              <Icone nom={toast.type === 'erreur' ? 'fermer' : toast.type === 'succes' ? 'coche' : 'info'} taille={14} epaisseur={2.6} couleur="#fff" />
            </motion.span>
            {toast.texte}
          </motion.div>
        )}
      </AnimatePresence>
      <Etagere />
      <ChoixPomodoro />
      <InfoBulles />
    </MotionConfig>
  )
}
