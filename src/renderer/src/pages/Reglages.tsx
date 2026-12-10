// Réglages : modifiables sans mot de passe. Il reste demandé pour les sites autorisés, le mot de passe lui-même
// et les deux réglages de sécurité (anti-impulsion, erreurs avant délai).

import { createContext, useContext, useEffect, useState } from 'react'
import { Curseur, Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { WIDGETS_BARRE, WIDGETS_BARRE_DEFAUT } from '../WidgetsBarre'
import { api } from '../lib/api'
import { definirPack, jouer } from '../lib/sons'
import { demanderJeton, maj, toast, useMagasin } from '../lib/store'

// Catégories, comme les Paramètres de Windows : un menu à gauche, une recherche, et seulement les réglages choisis
export const CATEGORIES_REGLAGES = [
  { id: 'systeme', nom: 'Système', icone: 'reglages', couleur: '#2F6BFF' },
  { id: 'appareils', nom: 'Bluetooth et appareils', icone: 'bluetooth', couleur: '#0E9AAE' },
  { id: 'reseau', nom: 'Réseau et Internet', icone: 'globe', couleur: '#10B981' },
  { id: 'personnalisation', nom: 'Personnalisation', icone: 'palette', couleur: '#E8364F' },
  { id: 'applis', nom: 'Applis', icone: 'grille', couleur: '#8B5CF6' },
  { id: 'concentration', nom: 'Concentration', icone: 'cible', couleur: '#F2701F' },
  { id: 'securite', nom: 'Sécurité', icone: 'cadenas', couleur: '#5B6478' }
] as const
type Cat = (typeof CATEGORIES_REGLAGES)[number]['id']
const CtxReglages = createContext<{ cat: Cat; recherche: string }>({ cat: 'systeme', recherche: '' })
const correspond = (texte: string, q: string) => !q || sansAccents(texte).includes(sansAccents(q))
const sansAccents = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function Section({ titre, icone, cat, children }: { titre: string; icone: string; cat: Cat; children: React.ReactNode }) {
  const c = useContext(CtxReglages)
  // en recherche : toutes les catégories, seulement les lignes qui correspondent (voir .section-reglages dans styles.css)
  if (!c.recherche && cat !== c.cat) return null
  return (
    <Verre rayon={26} className="section-reglages p-6 flex flex-col gap-4" data-titre-trouve={c.recherche && correspond(titre, c.recherche) ? '' : undefined}>
      <div className="flex items-center gap-2">
        <Icone nom={icone} taille={18} couleur="var(--accent)" />
        <h2 className="m-0 text-[17px] font-bold">{titre}</h2>
      </div>
      {children}
    </Verre>
  )
}

function Ligne({ label, aide, children }: { label: string; aide?: string; children: React.ReactNode }) {
  const { recherche } = useContext(CtxReglages)
  if (recherche && !correspond(label + ' ' + (aide ?? ''), recherche)) return null
  return (
    // Le texte garde au moins 240 px ; si les contrôles ne tiennent pas à côté, ils passent dessous (alignés à droite)
    <div className="ligne-reglage flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex flex-col flex-1 min-w-[240px]">
        <span className="text-[14px] font-medium">{label}</span>
        {aide && (
          <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
            {aide}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 max-w-full ml-auto">{children}</div>
    </div>
  )
}

function Interrupteur({ valeur, changer, label }: { valeur: boolean; changer: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={valeur} aria-label={label} className="relative w-12 h-7 rounded-full border-0 p-0" style={{ background: valeur ? '#10B981' : 'rgba(91,100,120,.3)', transition: 'background .3s' }} onClick={() => (jouer('tick'), changer(!valeur))}>
      <span className="absolute top-1 w-5 h-5 rounded-full bg-white" style={{ left: valeur ? 24 : 4, transition: 'left .3s cubic-bezier(.3,1.5,.45,1)', boxShadow: '0 2px 6px rgba(0,0,0,.2)' }} />
    </button>
  )
}

function Nombre({ valeur, changer, min, max, suffixe }: { valeur: number; changer: (v: number) => void; min: number; max: number; suffixe?: string }) {
  return (
    <span className="flex items-center gap-1">
      <input className="champ w-20 text-center py-[6px]" type="number" min={min} max={max} defaultValue={valeur} onBlur={(e) => changer(Math.max(min, Math.min(max, Number(e.target.value) || min)))} />
      {suffixe && <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>{suffixe}</span>}
    </span>
  )
}

function Heure({ valeur, changer }: { valeur: string; changer: (v: string) => void }) {
  return <input className="champ py-[6px]" type="time" defaultValue={valeur} onBlur={(e) => e.target.value && changer(e.target.value)} />
}

export function Reglages() {
  const r = useMagasin((e) => e.reglages)
  const [sites, setSites] = useState<string[]>([])
  const [nouveauSite, setNouveauSite] = useState('')
  const [ecole, setEcole] = useState<{ id: string; nom: string; url: string }[]>([])
  const [masques, setMasques] = useState<{ id: string; nom: string }[]>([])
  const [mdp, setMdp] = useState('')
  const [cat, setCat] = useState<Cat>('systeme')
  const [recherche, setRecherche] = useState('')
  const [versions, setVersions] = useState<{ workos: string; windows: string; build: string; electron: string; chrome: string } | null>(null)
  const [verdicts, setVerdicts] = useState<{ domaine: string; usage: 'travail' | 'divertissement'; source: 'auto' | 'toi'; raison: string }[]>([])
  const chargerVerdicts = () => api('sites:verdicts').then((v) => v && setVerdicts(v)).catch(() => {})

  useEffect(() => {
    api('sites:liste').then((s) => s && setSites(s.autorises))
    api('config', 'ecole').then((c) => c && setEcole(c.outils ?? []))
    api('logiciels:masques').then((m) => m && setMasques(m))
    chargerVerdicts()
    api('systeme:versions').then((v) => v && setVersions(v)).catch(() => {})
  }, [])

  async function classerSite(domaine: string, usage: 'travail' | 'divertissement' | null) {
    jouer('tick')
    await api('sites:choisir', domaine, usage)
    chargerVerdicts()
  }

  async function sauver(partiel: Record<string, any>) {
    const securite = Object.keys(partiel).some((k) => k === 'antiImpulsionSecondes' || k === 'tentativesAvantDelai')
    const j = securite ? await demanderJeton('Mot de passe requis pour les réglages de sécurité.') : undefined
    if (securite && !j) return
    try {
      const nv = await api('reglages:modifier', partiel, j)
      maj({ reglages: nv })
      toast('Réglage enregistré', 'succes')
    } catch (e) {
      toast((e as Error).message === 'MOT_DE_PASSE_REQUIS' ? 'Mot de passe expiré, réessaie.' : (e as Error).message, 'erreur')
    }
  }

  async function sauverSites(liste: string[]) {
    const j = await demanderJeton('Modifier les sites autorisés')
    if (!j) return
    try {
      setSites(await api('sites:modifier', liste, j))
      jouer('coche')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }

  async function sauverEcole() {
    try {
      setEcole(await api('ecole:modifier', ecole))
      toast('Outils de l’école enregistrés. Clique sur Re-scanner dans l’accueil.', 'succes')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }

  const p = r.pomodoro ?? {}
  return (
    <CtxReglages.Provider value={{ cat, recherche: recherche.trim() }}>
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="m-0 text-[40px] font-bold" style={{ letterSpacing: '-0.035em' }}>
            Réglages
          </h1>
          <p className="m-0 mt-1 text-[15px]" style={{ color: 'var(--texte2)' }}>
            WorkOS et Windows, sans quitter WorkOS.
          </p>
        </div>
        <label className="champ flex items-center gap-2 py-2 px-3 flex-1 max-w-[360px] min-w-[220px]">
          <Icone nom="loupe" taille={15} />
          <input className="bg-transparent border-0 outline-none flex-1 text-[14px]" style={{ color: 'var(--texte)' }} placeholder="Rechercher un réglage" value={recherche} onChange={(e) => setRecherche(e.target.value)} aria-label="Rechercher un réglage" />
          {recherche && (
            <button className="border-0 bg-transparent p-0 flex" onClick={() => setRecherche('')} aria-label="Effacer la recherche">
              <Icone nom="fermer" taille={13} />
            </button>
          )}
        </label>
        <button
          className="btn-verre souleve h-10 px-4 text-[13px] flex items-center gap-2"
          onClick={async () => {
            const j = 'libre'
            if (j) api('config:dossier', j)
          }}
        >
          <Icone nom="dossier" taille={14} /> Ouvrir le dossier config
        </button>
      </div>

      <div className="flex gap-6 items-start">
        <nav className="flex flex-col gap-1 flex-none sticky top-4" style={{ width: 240 }} aria-label="Catégories de réglages">
          {CATEGORIES_REGLAGES.map((c) => (
            <button
              key={c.id}
              className="border-0 rounded-2xl h-11 px-3 flex items-center gap-3 text-left text-[14px]"
              style={{ background: !recherche && cat === c.id ? 'var(--piste)' : 'transparent', fontWeight: !recherche && cat === c.id ? 650 : 500, color: 'var(--texte)' }}
              onClick={() => (jouer('onglet'), setRecherche(''), setCat(c.id))}
            >
              <span className="w-8 h-8 rounded-[10px] flex items-center justify-center flex-none" style={{ background: c.couleur }}>
                <Icone nom={c.icone} taille={16} couleur="#fff" />
              </span>
              {c.nom}
            </button>
          ))}
        </nav>
      <div className={`flex-1 min-w-0 flex flex-col gap-5 ${recherche.trim() ? 'recherche-active' : ''}`}>
        <Section titre="Général" icone="reglages" cat="systeme">
          <Ligne label="Ton prénom" aide="Pour le message d’accueil">
            <input className="champ py-[6px]" defaultValue={r.prenom} onBlur={(e) => e.target.value.trim() && e.target.value !== r.prenom && sauver({ prenom: e.target.value.trim() })} />
          </Ligne>
          <Ligne label="Animation de démarrage">
            <Interrupteur label="Animation de démarrage" valeur={r.demarrage?.animation !== false} changer={(v) => sauver({ demarrage: { animation: v } })} />
          </Ligne>
          <Ligne label="Demander l’objectif au démarrage">
            <Interrupteur label="Objectif au démarrage" valeur={r.demarrage?.objectif !== false} changer={(v) => sauver({ demarrage: { objectif: v } })} />
          </Ligne>
        </Section>

        <Section titre="Écran" icone="ecran" cat="systeme">
          <Ligne label="Écran de veille" aide="Après quelques minutes sans souris ni clavier (pas pendant une vidéo, de la musique ou un plein écran). Disparaît au moindre geste.">
            <span className="flex flex-wrap gap-1 justify-end items-center">
              <Interrupteur label="Écran de veille" valeur={r.veille?.actif !== false} changer={(v) => sauver({ veille: { actif: v } })} />
              {([1, 3, 5, 10, 15] as const).map((m) => (
                <button key={m} className="border-0 rounded-full h-8 px-3 text-[12.5px]" style={{ background: (r.veille?.minutes ?? 5) === m ? 'var(--bouton)' : 'var(--piste)', color: (r.veille?.minutes ?? 5) === m ? 'var(--bouton-texte)' : 'var(--texte)' }} onClick={() => (jouer('tick'), sauver({ veille: { minutes: m } }))}>
                  {m} min
                </button>
              ))}
              {(
                [
                  ['horloge', 'Horloge animée'],
                  ['noir', 'Noir']
                ] as const
              ).map(([id, nom]) => (
                <button key={id} className="border-0 rounded-full h-8 px-3 text-[12.5px]" style={{ background: (r.veille?.style ?? 'horloge') === id ? 'var(--bouton)' : 'var(--piste)', color: (r.veille?.style ?? 'horloge') === id ? 'var(--bouton-texte)' : 'var(--texte)' }} onClick={() => (jouer('tick'), sauver({ veille: { style: id } }))}>
                  {nom}
                </button>
              ))}
              <button className="btn-verre h-8 px-3 text-[12.5px]" onClick={() => api('veille:tester')}>
                Essayer
              </button>
            </span>
          </Ligne>
          <Ligne label="Moniteur du PC" aide="Processeur, mémoire et disque en direct, et les applis qui consomment le plus.">
            <button className="btn-noir h-9 px-4 text-[13px] flex items-center gap-2" onClick={() => (jouer('onglet'), maj({ onglet: 'moniteur' }))}>
              <Icone nom="etincelle" taille={13} couleur="currentColor" /> Ouvrir le moniteur
            </button>
          </Ligne>
          <Ligne label="Vidéo flottante" aide="Quand tu passes dans un logiciel, la vidéo en cours (tuto) sort en petite fenêtre au-dessus de tes applis.">
            <Interrupteur label="Vidéo flottante" valeur={r.videoFlottante !== false} changer={(v) => sauver({ videoFlottante: v })} />
          </Ligne>
        </Section>

        <ReglagesWindows cat="systeme" />

        <Section titre="Barre et bureau" icone="grille" cat="personnalisation">
          <Ligne label="Cacher la barre des tâches Windows" aide="Remplacée par la barre WorkOS (bas de l’écran). Remise à la fermeture.">
            <Interrupteur label="Cacher la barre des tâches" valeur={r.cacherBarreWindows !== false} changer={(v) => sauver({ cacherBarreWindows: v })} />
          </Ligne>
          <Ligne label="Éléments de la barre" aide="Ce que tu veux voir dans la barre du bas (le logo WorkOS et tes applis ouvertes restent toujours).">
            <span className="flex flex-wrap gap-1 justify-end max-w-[420px]">
              {(
                [
                  ['objectif', 'Projet / objectif'],
                  ['demarrer', 'Menu Démarrer'],
                  ['internet', 'Internet'],
                  ['ia', 'Assistant IA'],
                  ['messages', 'Messages'],
                  ['reglages', 'Centre de contrôle'],
                  ['conversations', 'Conversations épinglées']
                ] as const
              ).map(([id, nom]) => {
                const actif = (r.barreElements ?? {})[id] !== false
                return (
                  <button key={id} className="border-0 rounded-full h-8 px-3 text-[12.5px] flex items-center gap-1" style={{ background: actif ? 'var(--bouton)' : 'var(--piste)', color: actif ? 'var(--bouton-texte)' : 'var(--texte)' }} onClick={() => (jouer('tick'), sauver({ barreElements: { ...(r.barreElements ?? {}), [id]: !actif } }))}>
                    <Icone nom={actif ? 'coche' : 'plus'} taille={11} couleur="currentColor" epaisseur={2.6} /> {nom}
                  </button>
                )
              })}
            </span>
          </Ligne>
          <Ligne label="Widgets de la barre" aide="Ce qui s’affiche à droite de la barre du bas (clic droit sur la barre pour revenir ici). Flèches pour changer l’ordre.">
            <WidgetsBarreChoix valeur={r.barreWidgets ?? WIDGETS_BARRE_DEFAUT} changer={(v) => sauver({ barreWidgets: v })} />
          </Ligne>
          <Ligne label="Barre du bas verrouillée" aide="Toute la largeur, toujours visible, comme la barre de Windows : les fenêtres agrandies s’arrêtent au-dessus.">
            <Interrupteur label="Barre verrouillée" valeur={r.barreFixe === true} changer={(v) => sauver({ barreFixe: v })} />
          </Ligne>
          <Ligne label="Touche Windows" aide="Ouvre le menu Démarrer de WorkOS au lieu de celui de Windows (Win+E, Win+Tab… restent normaux). Prend effet au prochain démarrage.">
            <Interrupteur label="Touche Windows vers WorkOS" valeur={r.toucheWindows !== false} changer={(v) => sauver({ toucheWindows: v })} />
          </Ligne>
          <Ligne label="Fond d’écran WorkOS" aide="Ton fond d’écran Windows est remplacé par celui de WorkOS (Win+Tab ne montre plus ton bureau). Remis à la fermeture. Prend effet au prochain démarrage.">
            <Interrupteur label="Fond d’écran WorkOS" valeur={r.fondEcranWorkOS !== false} changer={(v) => sauver({ fondEcranWorkOS: v })} />
          </Ligne>
          <Ligne label="Raccourcis" aide="Accueil · Assistant IA (modifiables dans reglages.json)">
            <span className="text-[13px] font-mono">
              {r.raccourcis?.accueil} · {r.raccourcis?.assistant}
            </span>
          </Ligne>
        </Section>

        <Section titre="Navigateur" icone="globe" cat="reseau">
          <Ligne label="Navigateur" aide="Intégré, ou ton vrai navigateur (profil « WorkOS » : tes mots de passe y sont gardés), surveillé par WorkOS avec les mêmes sites autorisés.">
            <ChoixNavigateur valeur={r.navigateurExterne ?? ''} changer={(v) => sauver({ navigateurExterne: v || null })} />
          </Ligne>
          <Ligne label="Autres navigateurs rouverts dans WorkOS" aide="Ton Chrome habituel, Firefox, Opera, Vivaldi, Arc, Tor… ouverts hors de WorkOS (lien cliqué dans Discord, raccourci du bureau) : la page est rouverte dans le navigateur de WorkOS, avec tes sites autorisés.">
            <Interrupteur label="Autres navigateurs rouverts dans WorkOS" valeur={r.rapatrierNavigateurs !== false} changer={(v) => sauver({ rapatrierNavigateurs: v })} />
          </Ligne>
          {r.navigateurExterne && <ComptesNavigateur />}
        </Section>

        <ReglagesWindows cat="reseau" />
        <ReglagesWindows cat="appareils" />
        <ReglagesWindows cat="personnalisation" />

        <Section titre="Musique et messages" icone="note" cat="applis">
          <Ligne label="Applis de musique et de messages" aide="Celles qui s’affichent dans les panneaux Musique et Messages">
            <span className="flex gap-2">
              {(['musique', 'messages'] as const).map((t) => (
                <button key={t} className="btn-verre h-9 px-3 text-[13px]" onClick={() => (jouer('pop'), maj({ panneau: t, choisirApps: t }))}>
                  {t === 'musique' ? 'Musique…' : 'Messages…'}
                </button>
              ))}
            </span>
          </Ligne>
        </Section>

        <ReglagesWindows cat="applis" />

        <Section titre="Pomodoro" icone="horloge" cat="concentration">
          <Ligne label="Au début d’un Pomodoro" aide="Ta musique, une ambiance, un son de départ ou rien.">
            <button className="btn-verre h-9 px-4 text-[13px]" onClick={() => (jouer('pop'), maj({ choixPomodoro: 'reglages' }))}>
              {({ musique: 'Ma musique', ambiance: 'Une ambiance', son: 'Un son de départ', rien: 'Rien' } as Record<string, string>)[r.pomodoroDemarrage?.mode ?? ''] ?? 'Choisir'} · changer
            </button>
          </Ligne>
          <Ligne label="Travail">
            <Nombre valeur={p.travail ?? 25} min={5} max={120} suffixe="min" changer={(v) => sauver({ pomodoro: { travail: v } })} />
          </Ligne>
          <Ligne label="Pause">
            <Nombre valeur={p.pause ?? 5} min={1} max={30} suffixe="min" changer={(v) => sauver({ pomodoro: { pause: v } })} />
          </Ligne>
          <Ligne label="Longue pause">
            <Nombre valeur={p.longuePause ?? 15} min={5} max={60} suffixe="min" changer={(v) => sauver({ pomodoro: { longuePause: v } })} />
          </Ligne>
          <Ligne label="Longue pause toutes les">
            <Nombre valeur={p.sessionsAvantLonguePause ?? 4} min={2} max={8} suffixe="sessions" changer={(v) => sauver({ pomodoro: { sessionsAvantLonguePause: v } })} />
          </Ligne>
          <Ligne label="Écran de pause plein écran">
            <Interrupteur label="Écran de pause" valeur={p.ecranPausePleinEcran !== false} changer={(v) => sauver({ pomodoro: { ecranPausePleinEcran: v } })} />
          </Ligne>
        </Section>

        <Section titre="Sons et animations" icone="volume" cat="personnalisation">
          <Ligne label="Volume des sons d’interface">
            <Curseur valeur={Math.round((r.sons?.volumeInterface ?? 0.35) * 100)} couleur="#2F6BFF" label="Volume des sons" className="w-40" onChange={(v) => api('reglages:modifier', { sons: { volumeInterface: v / 100 } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="Muet">
            <Interrupteur label="Muet" valeur={!!r.sons?.muet} changer={(v) => api('reglages:modifier', { sons: { muet: v } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="Style des sons" aide="Verre : sons enregistrés (pack Kenney, CC0). Synthèse : les anciens sons générés.">
            <span className="flex gap-1">
              {(
                [
                  ['verre', 'Verre'],
                  ['synthese', 'Synthèse']
                ] as const
              ).map(([id, nom]) => (
                <button
                  key={id}
                  className="border-0 rounded-full h-9 px-3 text-[13px]"
                  style={{ background: (r.sons?.style ?? 'verre') === id ? 'var(--bouton)' : 'var(--piste)', color: (r.sons?.style ?? 'verre') === id ? 'var(--bouton-texte)' : 'var(--texte)' }}
                  onClick={async () => {
                    const x = await api('reglages:modifier', { sons: { style: id } })
                    maj({ reglages: x })
                    const s = await api('sons:liste')
                    definirPack(s?.pack ?? [], id === 'verre')
                    jouer('coche')
                  }}
                >
                  {nom}
                </button>
              ))}
            </span>
          </Ligne>
          <Ligne label="Animations réduites">
            <Interrupteur label="Animations réduites" valeur={!!r.animationsReduites} changer={(v) => api('reglages:modifier', { animationsReduites: v }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="Fond animé (taches pastel)">
            <Interrupteur label="Fond animé" valeur={r.fondAnime !== false} changer={(v) => api('reglages:modifier', { fondAnime: v }).then((x) => maj({ reglages: x }))} />
          </Ligne>
        </Section>

        <Section titre="Apparence et nuit" icone="lune" cat="personnalisation">
          <Ligne label="Thème" aide="Auto : verre fumé le soir">
            <select className="champ py-[6px]" value={r.theme?.mode ?? 'clair'} onChange={(e) => api('reglages:modifier', { theme: { mode: e.target.value } }).then((x) => maj({ reglages: x }))}>
              <option value="clair">Clair (verre liquide)</option>
              <option value="sombre">Sombre (verre fumé)</option>
              <option value="auto">Auto selon l’heure</option>
            </select>
          </Ligne>
          <Ligne label="Mode nuit automatique" aide="Tons chauds et luminosité réduite">
            <Interrupteur label="Mode nuit" valeur={r.nuit?.actif !== false} changer={(v) => api('reglages:modifier', { nuit: { actif: v } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="À partir de">
            <Heure valeur={r.nuit?.debut ?? '21:00'} changer={(v) => api('reglages:modifier', { nuit: { debut: v } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="Couleurs chaudes sur tout l’écran" aide="Comme la veilleuse de Windows : moins de lumière bleue partout, barres et logiciels compris (Photoshop aussi).">
            <Interrupteur label="Couleurs chaudes sur tout l’écran" valeur={r.nuit?.filtreEcran !== false} changer={(v) => api('reglages:modifier', { nuit: { filtreEcran: v } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="Garder les vraies couleurs dans les logiciels d’étalonnage" aide="Resolve, Photoshop, Lightroom, Substance, Nuke : pas de mode nuit quand ils sont devant (utile pour juger des couleurs).">
            <Interrupteur label="Vraies couleurs dans les logiciels d’étalonnage" valeur={!!r.nuit?.couleursVraies} changer={(v) => api('reglages:modifier', { nuit: { couleursVraies: v } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
          <Ligne label="Intensité" aide={`${6500 - Math.round((r.nuit?.intensite ?? 0.35) * 3100)} K (6500 K = couleurs normales)`}>
            <Curseur valeur={Math.round((r.nuit?.intensite ?? 0.35) * 100)} couleur="#F2701F" label="Intensité du mode nuit" className="w-40" onChange={(v) => api('reglages:modifier', { nuit: { intensite: v / 100 } }).then((x) => maj({ reglages: x }))} />
          </Ligne>
        </Section>

        <Section titre="Bien-être" icone="respiration" cat="concentration">
          <Ligne label="Règle 20-20-20 pour les yeux">
            <Interrupteur label="20-20-20" valeur={r.yeux?.actif !== false} changer={(v) => sauver({ yeux: { actif: v } })} />
          </Ligne>
          <Ligne label="Rappel boire de l’eau (pauses)">
            <Interrupteur label="Eau" valeur={r.rappelsPauses?.eau !== false} changer={(v) => sauver({ rappelsPauses: { eau: v } })} />
          </Ligne>
          <Ligne label="Rappel étirements (pauses)">
            <Interrupteur label="Étirements" valeur={r.rappelsPauses?.etirement !== false} changer={(v) => sauver({ rappelsPauses: { etirement: v } })} />
          </Ligne>
          <Ligne label="Rappel posture (pauses)">
            <Interrupteur label="Posture" valeur={r.rappelsPauses?.posture !== false} changer={(v) => sauver({ rappelsPauses: { posture: v } })} />
          </Ligne>
          <Ligne label="Respiration au démarrage et en pause">
            <Interrupteur label="Respiration" valeur={r.respiration?.auDemarrage !== false} changer={(v) => sauver({ respiration: { auDemarrage: v, pendantPauses: v } })} />
          </Ligne>
          <Ligne label="Heure de fin de journée">
            <Interrupteur label="Fin de journée" valeur={r.finDeJournee?.actif !== false} changer={(v) => sauver({ finDeJournee: { actif: v } })} />
            <Heure valeur={r.finDeJournee?.heure ?? '23:00'} changer={(v) => sauver({ finDeJournee: { heure: v } })} />
          </Ligne>
        </Section>

        <Section titre="Suivi et motivation" icone="stats" cat="concentration">
          <Ligne label="Alerte anti-procrastination" aide="Un jeu, Netflix, TikTok… passe devant : alerte de 10 s, puis WorkOS ferme l’appli et retire 50 XP. Clic droit sur une appli dans le menu Démarrer pour changer son classement.">
            <Interrupteur label="Alerte anti-procrastination" valeur={r.antiProcrastination !== false} changer={(v) => sauver({ antiProcrastination: v })} />
          </Ligne>
          <Ligne label="Pause du compteur après" aide="Sans souris ni clavier">
            <Nombre valeur={r.inactiviteMinutes ?? 5} min={1} max={30} suffixe="min" changer={(v) => sauver({ inactiviteMinutes: v })} />
          </Ligne>
          <Ligne label="Seuil d’une journée de série">
            <Nombre valeur={r.serieSeuilMinutes ?? 60} min={10} max={480} suffixe="min" changer={(v) => sauver({ serieSeuilMinutes: v })} />
          </Ligne>
          <Ligne label="Bonus Focus par pomodoro">
            <Nombre valeur={r.scoreFocus?.bonusParPomodoro ?? 2} min={0} max={10} suffixe="points" changer={(v) => sauver({ scoreFocus: { bonusParPomodoro: v } })} />
          </Ligne>
        </Section>

        <Section titre="Sites autorisés" icone="globe" cat="reseau">
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Un domaine autorise aussi ses sous-domaines. Les IA, Office, Teams, l’école et YouTube (tutos) sont ajoutés automatiquement.
          </span>
          <div className="flex gap-2 flex-wrap">
            {sites.map((s) => (
              <span key={s} className="flex items-center gap-1 h-8 pl-3 pr-1 rounded-full text-[13px]" style={{ background: 'var(--piste)' }}>
                {s}
                <button className="border-0 bg-transparent p-1" aria-label={`Retirer ${s}`} onClick={() => sauverSites(sites.filter((x) => x !== s))}>
                  <Icone nom="fermer" taille={11} />
                </button>
              </span>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (nouveauSite.trim()) sauverSites([...sites, nouveauSite.trim()]).then(() => setNouveauSite(''))
            }}
          >
            <input className="champ flex-1 py-2 text-[13px]" value={nouveauSite} onChange={(e) => setNouveauSite(e.target.value)} placeholder="ex. docs.unrealengine.com" aria-label="Nouveau site" />
            <button className="btn-noir souleve h-10 px-4 text-[13px]">Ajouter</button>
          </form>
        </Section>

        <Section titre="À propos" icone="apropos" cat="systeme">
          <Ligne label="Version de WorkOS">
            <span className="text-[15px] font-bold">{versions?.workos ?? '…'}</span>
          </Ligne>
          <Ligne label="Windows" aide={versions ? `Version ${versions.build}` : undefined}>
            <span className="text-[14px] font-semibold">{versions?.windows ?? '…'}</span>
          </Ligne>
          <Ligne label="Moteur" aide="Electron et Chromium utilisés par WorkOS et son navigateur">
            <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              {versions ? `Electron ${versions.electron} · Chromium ${versions.chrome.split('.')[0]}` : '…'}
            </span>
          </Ligne>
        </Section>

        <Section titre="Sites analysés" icone="cible" cat="reseau">
          <Ligne label="Analyser les sites inconnus" aide="Un site qui n’est pas dans ta liste est lu (nom, titre, description) : permis si c’est pour le travail (banque d’images, documentation, cours…), bloqué si c’est du divertissement. Dans le doute, WorkOS te demande. Marche aussi dans Chrome, Edge ou Brave supervisés, avec les vidéos YouTube (tutos seulement).">
            <Interrupteur label="Analyser les sites inconnus" valeur={r.analyseSites !== false} changer={(v) => sauver({ analyseSites: v })} />
          </Ligne>
          {verdicts.length === 0 ? (
            <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              Aucun site analysé pour l’instant. Ceux que tu visites apparaîtront ici ; clique sur un site pour changer son classement.
            </span>
          ) : (
            <div className="flex gap-2 flex-wrap">
              {verdicts.map((v) => (
                <span key={v.domaine} className="flex items-center gap-1 h-8 pl-1 pr-1 rounded-full text-[13px]" style={{ background: 'var(--piste)' }} title={v.raison}>
                  <button
                    className="border-0 rounded-full h-6 px-2 text-[11.5px] font-semibold"
                    style={{ background: v.usage === 'travail' ? 'rgba(16,185,129,.16)' : 'rgba(232,54,79,.14)', color: v.usage === 'travail' ? '#0F8A5F' : '#C2334D' }}
                    aria-label={`${v.domaine} : ${v.usage}. Changer`}
                    onClick={() => classerSite(v.domaine, v.usage === 'travail' ? 'divertissement' : 'travail')}
                  >
                    {v.usage === 'travail' ? 'Travail' : 'Divertissement'}
                  </button>
                  <span className="px-1">{v.domaine}</span>
                  {v.source === 'toi' && (
                    <span className="text-[11px]" style={{ color: 'var(--texte2)' }}>
                      (toi)
                    </span>
                  )}
                  <button className="border-0 bg-transparent p-1" aria-label={`Oublier ${v.domaine}`} title="Oublier (sera réanalysé)" onClick={() => classerSite(v.domaine, null)}>
                    <Icone nom="fermer" taille={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </Section>

        <Section titre="École" icone="chapeau" cat="reseau">
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Colle l’adresse exacte de l’Omnivox / Léa et du Moodle de ton école (copie-la depuis ton navigateur habituel).
          </span>
          {ecole.map((o, i) => (
            <Ligne key={o.id} label={o.nom}>
              <input className="champ py-[6px] w-[280px] text-[13px]" value={o.url} onChange={(e) => setEcole((l) => l.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)))} />
            </Ligne>
          ))}
          <button className="btn-noir souleve h-10 px-4 text-[13px] self-end" onClick={sauverEcole}>
            Enregistrer
          </button>
        </Section>

        <Section titre="Sécurité" icone="cadenas" cat="securite">
          <Ligne label="Compte à rebours avant de quitter">
            <Nombre valeur={r.antiImpulsionSecondes ?? 30} min={5} max={300} suffixe="s" changer={(v) => sauver({ antiImpulsionSecondes: v })} />
          </Ligne>
          <Ligne label="Erreurs avant délai d’attente">
            <Nombre valeur={r.tentativesAvantDelai ?? 5} min={3} max={10} changer={(v) => sauver({ tentativesAvantDelai: v })} />
          </Ligne>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              const j = await demanderJeton('Changer le mot de passe', true)
              if (!j) return
              const res = await api('mdp:changer', j, mdp)
              if (res?.ok) {
                setMdp('')
                jouer('succes')
                toast('Mot de passe changé (ton code de secours reste le même)', 'succes')
              } else toast(res?.erreur ?? 'Erreur', 'erreur')
            }}
          >
            <input className="champ flex-1 py-2 text-[13px]" type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe" />
            <button className="btn-noir souleve h-10 px-4 text-[13px]" disabled={mdp.length < 6} style={{ opacity: mdp.length < 6 ? 0.4 : 1 }}>
              Changer
            </button>
          </form>
        </Section>

        <Section titre="Logiciels masqués" icone="oeilBarre" cat="applis">
          {masques.length === 0 ? (
            <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              Aucun. Clic droit sur un logiciel → « Masquer du catalogue ».
            </span>
          ) : (
            masques.map((m) => (
              <Ligne key={m.id} label={m.nom}>
                <button
                  className="btn-verre h-8 px-3 text-[12px]"
                  onClick={async () => {
                    await api('masquer', m.id, false)
                    setMasques((x) => x.filter((y) => y.id !== m.id))
                    maj({ scan: await api('scan') })
                  }}
                >
                  Réafficher
                </button>
              </Ligne>
            ))
          )}
        </Section>
      </div>
      </div>
    </div>
    </CtxReglages.Provider>
  )
}

function ChoixNavigateur({ valeur, changer }: { valeur: string; changer: (v: string) => void }) {
  const [liste, setListe] = useState<{ id: string; nom: string }[]>([])
  useEffect(() => {
    api('navexterne:liste').then((l) => l && setListe(l))
  }, [])
  return (
    <span className="flex gap-1 flex-wrap justify-end">
      {[{ id: '', nom: 'Intégré' }, ...liste].map((n) => (
        <button
          key={n.id}
          className="border-0 rounded-full h-9 px-3 text-[13px]"
          style={{ background: valeur === n.id ? 'var(--bouton)' : 'var(--piste)', color: valeur === n.id ? 'var(--bouton-texte)' : 'var(--texte)', fontWeight: valeur === n.id ? 600 : 500 }}
          onClick={() => (jouer('tick'), changer(n.id))}
        >
          {n.nom}
        </button>
      ))}
    </span>
  )
}

function WidgetsBarreChoix({ valeur, changer }: { valeur: string[]; changer: (v: string[]) => void }) {
  const ordre = [...valeur, ...WIDGETS_BARRE.map((w) => w.id).filter((id) => !valeur.includes(id))]
  return (
    <span className="flex flex-col gap-1 items-end">
      {ordre.map((id) => {
        const w = WIDGETS_BARRE.find((x) => x.id === id)
        if (!w) return null
        const actif = valeur.includes(id)
        const i = valeur.indexOf(id)
        return (
          <span key={id} className="flex items-center gap-1">
            {actif && (
              <>
                <button className="border-0 rounded-full w-7 h-7 flex items-center justify-center p-0" style={{ background: 'var(--piste)', opacity: i > 0 ? 1 : 0.35 }} disabled={i === 0} aria-label={`Monter ${w.nom}`} onClick={() => changer(valeur.map((x, k) => (k === i - 1 ? id : k === i ? valeur[i - 1] : x)))}>
                  <Icone nom="gauche" taille={12} />
                </button>
                <button className="border-0 rounded-full w-7 h-7 flex items-center justify-center p-0" style={{ background: 'var(--piste)', opacity: i < valeur.length - 1 ? 1 : 0.35 }} disabled={i === valeur.length - 1} aria-label={`Descendre ${w.nom}`} onClick={() => changer(valeur.map((x, k) => (k === i + 1 ? id : k === i ? valeur[i + 1] : x)))}>
                  <Icone nom="droite" taille={12} />
                </button>
              </>
            )}
            <button className="border-0 rounded-full h-8 px-3 text-[12.5px] w-[190px] text-left flex items-center gap-2" style={{ background: actif ? 'var(--bouton)' : 'var(--piste)', color: actif ? 'var(--bouton-texte)' : 'var(--texte)' }} onClick={() => (jouer('tick'), changer(actif ? valeur.filter((x) => x !== id) : [...valeur, id]))}>
              <Icone nom={actif ? 'coche' : 'plus'} taille={12} couleur="currentColor" epaisseur={2.6} /> {w.nom}
            </button>
          </span>
        )
      })}
    </span>
  )
}

// ---------- Réglages de Windows, dans WorkOS ----------
// Ce que WorkOS peut changer lui-même (Bluetooth, Wi-Fi, mode avion, volume, thème, luminosité) se règle ici ;
// le reste ouvre directement la bonne page des Paramètres de Windows, par-dessus WorkOS.
const PAGES_WINDOWS: Record<string, { titre: string; icone: string; pages: [string, string, string][] }> = {
  systeme: {
    titre: 'Windows',
    icone: 'ecran',
    pages: [
      ['Affichage', 'Résolution, échelle, écrans', 'ms-settings:display'],
      ['Son', 'Sorties, entrées, micro', 'ms-settings:sound'],
      ['Notifications', 'Ne pas déranger, applis', 'ms-settings:notifications'],
      ['Alimentation et veille', 'Mise en veille, écran', 'ms-settings:powersleep'],
      ['Stockage', 'Espace disque, nettoyage', 'ms-settings:storagesense'],
      ['Date et heure', 'Fuseau, synchronisation', 'ms-settings:dateandtime'],
      ['Langue et région', 'Clavier, formats', 'ms-settings:regionlanguage'],
      ['Windows Update', 'Mises à jour', 'ms-settings:windowsupdate'],
      ['Comptes', 'Ton compte, connexion', 'ms-settings:yourinfo'],
      ['Confidentialité', 'Caméra, micro, position', 'ms-settings:privacy'],
      ['Accessibilité', 'Texte, contraste, loupe', 'ms-settings:easeofaccess'],
      ['Tous les paramètres', 'Paramètres de Windows', 'ms-settings:']
    ]
  },
  appareils: {
    titre: 'Bluetooth et appareils',
    icone: 'bluetooth',
    pages: [
      ['Appareils Bluetooth', 'Associer un casque, une manette…', 'ms-settings:bluetooth'],
      ['Souris', 'Vitesse, boutons', 'ms-settings:mousetouchpad'],
      ['Clavier', 'Saisie, touches', 'ms-settings:typing'],
      ['Imprimantes et scanners', 'Ajouter, gérer', 'ms-settings:printers'],
      ['Stylet et Windows Ink', 'Tablette graphique', 'ms-settings:pen'],
      ['Exécution automatique', 'Clés USB, cartes', 'ms-settings:autoplay']
    ]
  },
  reseau: {
    titre: 'Réseau de Windows',
    icone: 'wifi',
    pages: [
      ['Wi-Fi', 'Réseaux, mots de passe', 'ms-settings:network-wifi'],
      ['Ethernet', 'Connexion par câble', 'ms-settings:network-ethernet'],
      ['VPN', 'Ajouter, se connecter', 'ms-settings:network-vpn'],
      ['Point d’accès mobile', 'Partager ta connexion', 'ms-settings:network-mobilehotspot'],
      ['Proxy', 'Réglages du proxy', 'ms-settings:network-proxy'],
      ['État du réseau', 'Dépannage, réinitialiser', 'ms-settings:network-status']
    ]
  },
  personnalisation: {
    titre: 'Apparence de Windows',
    icone: 'palette',
    pages: [
      ['Couleurs', 'Accent, transparence', 'ms-settings:colors'],
      ['Thèmes', 'Thèmes de Windows', 'ms-settings:themes'],
      ['Polices', 'Polices installées', 'ms-settings:fonts'],
      ['Écran de verrouillage', 'Image, applis', 'ms-settings:lockscreen']
    ]
  },
  applis: {
    titre: 'Applis de Windows',
    icone: 'grille',
    pages: [
      ['Applis installées', 'Désinstaller, réparer', 'ms-settings:appsfeatures'],
      ['Applis par défaut', 'Navigateur, lecteur…', 'ms-settings:defaultapps'],
      ['Applis au démarrage', 'Ce qui démarre avec Windows', 'ms-settings:startupapps'],
      ['Jeux', 'Game Bar, mode Jeu', 'ms-settings:gaming-gamebar']
    ]
  }
}

function ReglagesWindows({ cat }: { cat: Cat }) {
  const def = PAGES_WINDOWS[cat]
  const [r, setR] = useState<{ radios: { type: string; actif: boolean }[]; luminosite: number | null; themeSombre: boolean } | null>(null)
  const [son, setSon] = useState<{ volume: number; muet: boolean } | null>(null)
  const { recherche, cat: active } = useContext(CtxReglages)
  const visible = !!def && (!!recherche || active === cat)
  useEffect(() => {
    if (!visible) return
    api('systeme:rapides').then(setR).catch(() => {})
    if (cat === 'systeme') api('systeme:etat').then((e) => e && setSon(e.son)).catch(() => {})
  }, [visible, cat])
  if (!def) return null
  const radio = (t: string) => r?.radios.find((x) => x.type === t)
  const basculer = async (type: string, actif: boolean) => {
    setR((x) => x && { ...x, radios: x.radios.map((y) => (type === '*' || y.type === type ? { ...y, actif } : y)) })
    await api('systeme:radio', type, actif).catch(() => {})
    setTimeout(() => api('systeme:rapides').then(setR).catch(() => {}), 1200)
  }
  const ouvrir = (page: string) => (jouer('pop'), api('systeme:ouvrir', page))
  return (
    <Section titre={def.titre} icone={def.icone} cat={cat}>
      {cat === 'systeme' && son && (
        <Ligne label="Volume" aide="Le son de tout le PC">
          <Curseur key={String(Math.round(son.volume * 100))} valeur={Math.round(son.volume * 100)} couleur="var(--accent)" label="Volume" className="w-[220px]" onChange={(v) => (api('systeme:volume', v / 100), setSon({ volume: v / 100, muet: false }))} />
        </Ligne>
      )}
      {cat === 'systeme' && r?.luminosite != null && (
        <Ligne label="Luminosité" aide="Écran du portable">
          <Curseur key={String(r.luminosite)} valeur={r.luminosite} couleur="#E5A50A" label="Luminosité" className="w-[220px]" onChange={(v) => api('systeme:luminosite', v)} />
        </Ligne>
      )}
      {cat === 'appareils' && (
        <Ligne label="Bluetooth" aide={radio('Bluetooth') ? 'Casques, manettes, souris sans fil' : 'Pas de Bluetooth sur ce PC'}>
          {radio('Bluetooth') && <Interrupteur label="Bluetooth" valeur={!!radio('Bluetooth')?.actif} changer={(v) => basculer('Bluetooth', v)} />}
        </Ligne>
      )}
      {cat === 'reseau' && radio('WiFi') && (
        <Ligne label="Wi-Fi">
          <Interrupteur label="Wi-Fi" valeur={!!radio('WiFi')?.actif} changer={(v) => basculer('WiFi', v)} />
        </Ligne>
      )}
      {cat === 'reseau' && !!r?.radios.some((x) => x.type === 'WiFi' || x.type === 'MobileBroadband') && (
        <Ligne label="Mode avion" aide="Coupe le Wi-Fi et le Bluetooth">
          <Interrupteur label="Mode avion" valeur={r.radios.every((x) => !x.actif)} changer={(v) => basculer('*', !v)} />
        </Ligne>
      )}
      {cat === 'personnalisation' && r && (
        <Ligne label="Mode sombre de Windows" aide="Explorateur, Paramètres et applis de Windows">
          <Interrupteur label="Mode sombre de Windows" valeur={r.themeSombre} changer={async (v) => (setR({ ...r, themeSombre: v }), await api('systeme:theme-sombre', v))} />
        </Ligne>
      )}
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
        {def.pages
          .filter(([nom, aide]) => correspond(nom + ' ' + aide, recherche))
          .map(([nom, aide, page]) => (
            <button key={page} className="ligne-reglage border-0 rounded-2xl p-3 flex items-center gap-3 text-left" style={{ background: 'var(--piste)', color: 'var(--texte)' }} onClick={() => ouvrir(page)}>
              <span className="flex-1 min-w-0">
                <span className="block text-[13.5px] font-semibold truncate">{nom}</span>
                <span className="block text-[11.5px] truncate" style={{ color: 'var(--texte2)' }}>
                  {aide}
                </span>
              </span>
              <Icone nom="droite" taille={13} />
            </button>
          ))}
      </div>
    </Section>
  )
}

/** Comptes et mots de passe du navigateur de WorkOS : connexion au compte Google (ou Microsoft pour Edge). */
function ComptesNavigateur() {
  const [connecte, setConnecte] = useState<boolean | null>(null)
  useEffect(() => {
    api('navexterne:connecte').then(setConnecte).catch(() => {})
  }, [])
  return (
    <Ligne
      label="Comptes et mots de passe"
      aide={
        connecte
          ? 'Connecté à ton compte : tes mots de passe enregistrés sont là, et ce que tu enregistres y reste.'
          : 'Ce navigateur a son propre profil : connecte-le à ton compte Google pour retrouver les mots de passe de ton Chrome habituel. Il s’en souviendra ensuite.'
      }
    >
      <button className={connecte ? 'btn-verre h-9 px-4 text-[13px]' : 'btn-noir h-9 px-4 text-[13px]'} onClick={() => (jouer('pop'), api('navexterne:comptes').catch((e) => toast((e as Error).message, 'erreur')))}>
        {connecte ? 'Gérer' : 'Me connecter'}
      </button>
    </Ligne>
  )
}
