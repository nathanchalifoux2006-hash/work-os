// Accueil personnalisable : des widgets sur une grille de 3 colonnes (1, 2 ou 3 colonnes de large).
// Bouton « Personnaliser » : les widgets se mettent à trembler (comme sur iPhone), on les fait glisser pour
// changer l'ordre, on change leur taille, on les retire, et « + Ajouter un widget » ouvre la galerie.
// L'arrangement est gardé dans les réglages (accueilWidgets).

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { Modale } from '../composants/Modale'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, ouvrirNavigateur, toast, useMagasin } from '../lib/store'
import { OuvertsEtFavoris } from './Ouverts'
import { ProjetsEnCours } from './ProjetsEnCours'
import { Categories } from './Categories'
import { Pomodoro } from './Pomodoro'
import { MusiqueAmbiance } from './MusiqueAmbiance'
import { DefiDuJour } from './Defi'
import { useProjets } from '../lib/projets'
import { CollectionWidget, StatsDuJour, TempsEcranWidget, TropheesWidget } from './WidgetsStats'

type Taille = 1 | 2 | 3
interface Place {
  id: string
  taille: Taille
}

// ---------- Petits widgets ----------
function Horloge() {
  const [d, setD] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  return (
    <Verre rayon={28} className="p-5 flex flex-col justify-center gap-1 h-full">
      <span className="chiffres text-[52px] font-bold leading-none" style={{ letterSpacing: '-0.04em' }}>
        {d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
      </span>
      <span className="text-[15px] font-medium capitalize" style={{ color: 'var(--texte2)' }}>
        {d.toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' })}
      </span>
    </Verre>
  )
}

function Notes() {
  const [t, setT] = useState(() => localStorage.getItem('widget:notes') ?? '')
  useEffect(() => {
    const id = setTimeout(() => localStorage.setItem('widget:notes', t), 400)
    return () => clearTimeout(id)
  }, [t])
  return (
    <Verre rayon={28} className="p-5 flex flex-col gap-2 h-full">
      <h2 className="m-0 text-[16px] font-bold flex items-center gap-2">
        <Icone nom="crayon" taille={15} couleur="#E5A50A" /> Notes rapides
      </h2>
      <textarea
        className="flex-1 min-h-[110px] bg-transparent border-0 outline-none resize-none text-[14px] leading-relaxed"
        style={{ color: 'var(--texte)' }}
        placeholder="Une idée, un lien, une liste… (gardé automatiquement)"
        value={t}
        onChange={(e) => setT(e.target.value)}
        aria-label="Notes rapides"
      />
    </Verre>
  )
}

const CITATIONS = [
  ['La créativité, c’est l’intelligence qui s’amuse.', 'Albert Einstein'],
  ['Le secret pour avancer, c’est de commencer.', 'Mark Twain'],
  ['Fais-le, et si ça te fait peur, fais-le quand même.', 'Proverbe'],
  ['On ne trouve pas le temps, on le crée.', 'Proverbe'],
  ['L’inspiration existe, mais elle doit te trouver au travail.', 'Pablo Picasso'],
  ['La perfection est atteinte non quand il n’y a plus rien à ajouter, mais plus rien à retirer.', 'Antoine de Saint-Exupéry'],
  ['Un petit pas chaque jour fait les grands voyages.', 'Proverbe'],
  ['Le talent, c’est d’avoir envie de faire quelque chose.', 'Jacques Brel']
]

function Citation() {
  const jour = Math.floor(Date.now() / 86_400_000)
  const [texte, auteur] = CITATIONS[jour % CITATIONS.length]
  return (
    <Verre rayon={28} className="p-6 flex flex-col justify-center gap-3 h-full">
      <span className="text-[40px] leading-none font-serif" style={{ color: 'var(--accent)' }}>
        “
      </span>
      <p className="m-0 text-[17px] font-semibold leading-snug" style={{ letterSpacing: '-0.01em' }}>
        {texte}
      </p>
      <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
        — {auteur}
      </span>
    </Verre>
  )
}

function Echeances() {
  const projets = useProjets()
  const taches = useMemo(
    () =>
      (projets ?? [])
        .filter((p: any) => !p.archive)
        .flatMap((p: any) => p.sections.flatMap((s: any) => s.taches.filter((t: any) => !t.fait && t.echeance).map((t: any) => ({ ...t, projet: p.nom, couleur: p.couleur }))))
        .sort((a: any, b: any) => a.echeance.localeCompare(b.echeance))
        .slice(0, 6),
    [projets]
  )
  const auj = new Date().toISOString().slice(0, 10)
  return (
    <Verre rayon={28} className="p-5 flex flex-col gap-3 h-full">
      <h2 className="m-0 text-[16px] font-bold flex items-center gap-2">
        <Icone nom="calendrier" taille={15} couleur="#E8364F" /> Échéances
      </h2>
      {taches.length === 0 && (
        <p className="m-0 text-[13px]" style={{ color: 'var(--texte2)' }}>
          Aucune tâche avec une échéance. Ajoutes-en dans tes projets.
        </p>
      )}
      {taches.map((t: any) => (
        <div key={t.id} className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full flex-none" style={{ background: t.couleur }} />
          <span className="flex-1 min-w-0">
            <span className="block text-[13.5px] font-medium truncate">{t.texte}</span>
            <span className="block text-[11.5px] truncate" style={{ color: 'var(--texte2)' }}>
              {t.projet}
            </span>
          </span>
          <span className="text-[11.5px] font-semibold rounded-full px-2 py-[2px] flex-none" style={{ background: t.echeance < auj ? 'rgba(232,54,79,.14)' : 'var(--piste)', color: t.echeance < auj ? '#C2334D' : 'var(--texte2)' }}>
            {new Date(t.echeance + 'T12:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })}
          </span>
        </div>
      ))}
    </Verre>
  )
}

function Raccourcis() {
  const scan = useMagasin((e) => e.scan)
  const favoris = (scan?.logiciels ?? []).filter((l: any) => l.favori && l.installe).slice(0, 8)
  const liste = favoris.length ? favoris : (scan?.logiciels ?? []).filter((l: any) => l.installe && !l.aliasDe).slice(0, 8)
  return (
    <Verre rayon={28} className="p-5 flex flex-col gap-3 h-full">
      <h2 className="m-0 text-[16px] font-bold flex items-center gap-2">
        <Icone nom="etincelle" taille={15} couleur="#F2701F" /> Lancement rapide
      </h2>
      <div className="grid grid-cols-4 gap-2">
        {liste.map((l: any) => (
          <button key={l.id} className="souleve border-0 bg-transparent rounded-2xl p-2 flex flex-col items-center gap-1" onClick={() => (jouer('whoosh'), api('lancer', l.id))} aria-label={`Lancer ${l.nom}`}>
            <span className="profondeur w-11 h-11 flex items-center justify-center">{l.icone || l.logoCouleur ? <img src={l.icone ?? l.logoCouleur} alt="" className="w-10 h-10 object-contain" draggable={false} /> : <Icone nom="cube" taille={24} />}</span>
            <span className="text-[11px] truncate w-full text-center">{l.nom}</span>
          </button>
        ))}
      </div>
    </Verre>
  )
}

function Formations() {
  return (
    <Verre rayon={28} className="p-5 flex flex-col gap-3 h-full">
      <h2 className="m-0 text-[16px] font-bold flex items-center gap-2">
        <Icone nom="chapeau" taille={15} couleur="#8B5CF6" /> Apprendre
      </h2>
      <p className="m-0 text-[13px]" style={{ color: 'var(--texte2)' }}>
        Un tuto ciblé plutôt qu’un fil infini : cherche ce dont tu as besoin maintenant.
      </p>
      <button className="btn-noir souleve h-10 text-[13.5px]" onClick={() => maj({ onglet: 'tutos' })}>
        Ouvrir Tutos
      </button>
      <button className="btn-verre souleve h-10 text-[13.5px]" onClick={() => ouvrirNavigateur('https://freesound.org')}>
        Banque de sons
      </button>
    </Verre>
  )
}

// ---------- Catalogue ----------
interface DefWidget {
  id: string
  nom: string
  description: string
  icone: string
  taille: Taille
  tailles: Taille[]
  rendu: () => React.ReactNode
}

const CATALOGUE: DefWidget[] = [
  { id: 'ouverts', nom: 'Ouverts et favoris', description: 'Tes applis ouvertes et épinglées', icone: 'calques', taille: 3, tailles: [2, 3], rendu: () => <OuvertsEtFavoris /> },
  { id: 'pomodoro', nom: 'Pomodoro', description: 'Minuteur de concentration et ta plante', icone: 'horloge', taille: 1, tailles: [1], rendu: () => <Pomodoro /> },
  { id: 'musique', nom: 'Musique et ambiance', description: 'Lecture en cours et sons d’ambiance', icone: 'note', taille: 1, tailles: [1, 2], rendu: () => <MusiqueAmbiance /> },
  { id: 'defi', nom: 'Défis du jour', description: 'Tes défis et l’XP à gagner', icone: 'trophee', taille: 1, tailles: [1, 2], rendu: () => <DefiDuJour /> },
  { id: 'projets', nom: 'Projets en cours', description: 'Reprendre un projet d’un clic', icone: 'dossier', taille: 3, tailles: [2, 3], rendu: () => <ProjetsEnCours /> },
  { id: 'categories', nom: 'Logiciels', description: 'Toutes tes catégories de logiciels', icone: 'cube', taille: 3, tailles: [3], rendu: () => <Categories /> },
  { id: 'horloge', nom: 'Horloge', description: 'Grande heure et date', icone: 'horloge', taille: 1, tailles: [1, 2], rendu: () => <Horloge /> },
  { id: 'notes', nom: 'Notes rapides', description: 'Un bloc-notes toujours sous la main', icone: 'crayon', taille: 1, tailles: [1, 2, 3], rendu: () => <Notes /> },
  { id: 'echeances', nom: 'Échéances', description: 'Tes prochaines tâches à rendre', icone: 'calendrier', taille: 1, tailles: [1, 2], rendu: () => <Echeances /> },
  { id: 'citation', nom: 'Citation du jour', description: 'Une phrase pour se motiver', icone: 'etincelle', taille: 1, tailles: [1, 2], rendu: () => <Citation /> },
  { id: 'raccourcis', nom: 'Lancement rapide', description: 'Tes logiciels favoris', icone: 'etincelle', taille: 1, tailles: [1, 2], rendu: () => <Raccourcis /> },
  { id: 'apprendre', nom: 'Apprendre', description: 'Tutos et banques de ressources', icone: 'chapeau', taille: 1, tailles: [1], rendu: () => <Formations /> },
  { id: 'statsJour', nom: 'Stats du jour', description: 'Création, score Focus et série', icone: 'stats', taille: 1, tailles: [1, 2], rendu: () => <StatsDuJour /> },
  { id: 'tempsEcran', nom: 'Temps d’écran', description: 'Ton temps sur le PC aujourd’hui', icone: 'horloge', taille: 3, tailles: [2, 3], rendu: () => <TempsEcranWidget /> },
  { id: 'trophees', nom: 'Trophées', description: 'Tes trophées, d’un clic', icone: 'trophee', taille: 1, tailles: [1], rendu: () => <TropheesWidget /> },
  { id: 'collection', nom: 'Cartes Élan', description: 'Ta collection de cartes', icone: 'calques', taille: 1, tailles: [1], rendu: () => <CollectionWidget /> }
]

// Disposition par défaut : Pomodoro compact à côté de Musique (et des défis)
const DEFAUT: Place[] = [
  { id: 'ouverts', taille: 3 },
  { id: 'pomodoro', taille: 1 },
  { id: 'musique', taille: 1 },
  { id: 'defi', taille: 1 },
  { id: 'projets', taille: 3 },
  { id: 'categories', taille: 3 }
]

export function GrilleWidgets() {
  const enregistre: Place[] | undefined = useMagasin((e) => e.reglages.accueilWidgets)
  const [places, setPlaces] = useState<Place[]>(enregistre?.length ? enregistre : DEFAUT)
  const [edition, setEdition] = useState(false)
  const [galerie, setGalerie] = useState(false)
  const [glisse, setGlisse] = useState<number | null>(null)
  useEffect(() => {
    if (enregistre?.length && !edition) setPlaces(enregistre)
  }, [enregistre])

  const sauver = (p: Place[]) => {
    setPlaces(p)
    api('reglages:modifier', { accueilWidgets: p }).catch(() => {})
  }
  const def = (id: string) => CATALOGUE.find((w) => w.id === id)

  function deplacer(de: number, vers: number) {
    if (de === vers) return
    const p = [...places]
    const [x] = p.splice(de, 1)
    p.splice(vers, 0, x)
    setPlaces(p)
    setGlisse(vers)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end gap-2 -mb-1">
        <AnimatePresence>
          {edition && (
            <motion.span initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="flex gap-2">
              <button className="btn-verre h-9 px-4 text-[13px] flex items-center gap-1" onClick={() => (jouer('pop'), setGalerie(true))}>
                <Icone nom="plus" taille={14} /> Ajouter un widget
              </button>
              <button className="btn-verre h-9 px-4 text-[13px]" onClick={() => (jouer('tick'), sauver(DEFAUT), toast('Disposition d’origine remise', 'info'))}>
                Par défaut
              </button>
            </motion.span>
          )}
        </AnimatePresence>
        <button
          className={edition ? 'btn-noir h-9 px-4 text-[13px]' : 'btn-verre h-9 px-4 text-[13px] flex items-center gap-1'}
          onClick={() => {
            jouer(edition ? 'coche' : 'pop')
            if (edition) sauver(places)
            setEdition((e) => !e)
          }}
        >
          {edition ? (
            'Terminé'
          ) : (
            <>
              <Icone nom="crayon" taille={13} /> Personnaliser
            </>
          )}
        </button>
      </div>

      <div className="grid gap-5 items-stretch" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridAutoFlow: 'row dense' }}>
        {places.map((pl, i) => {
          const d = def(pl.id)
          if (!d) return null
          return (
            <motion.div
              key={pl.id}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className="relative min-w-0"
              style={{ gridColumn: `span ${Math.min(3, pl.taille)}`, opacity: glisse === i ? 0.6 : 1 }}
              draggable={edition}
              onDragStart={() => (setGlisse(i), jouer('tick'))}
              onDragEnter={() => glisse !== null && deplacer(glisse, i)}
              onDragOver={(e) => edition && e.preventDefault()}
              onDragEnd={() => setGlisse(null)}
            >
              {/* en mode édition, un widget vide (ex. aucune appli ouverte) garde un cadre pour qu'on le voie */}
              <div data-incliner={edition ? undefined : true} className={edition ? 'tremble' : ''} style={{ pointerEvents: edition ? 'none' : 'auto', height: '100%', animationDelay: `${(i % 4) * -0.12}s`, minHeight: edition ? 96 : undefined, borderRadius: 28, outline: edition ? '2px dashed color-mix(in srgb, var(--texte2) 35%, transparent)' : undefined, outlineOffset: 4 }}>
                {d.rendu()}
              </div>
              <AnimatePresence>
                {edition && (
                  <motion.div className="absolute -top-3 -left-3 right-3 flex justify-between items-start z-10" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
                    <button className="w-8 h-8 rounded-full border-0 flex items-center justify-center p-0 shadow-lg" style={{ background: '#E8364F', color: '#fff' }} aria-label={`Retirer ${d.nom}`} onClick={() => (jouer('whoosh'), setPlaces((p) => p.filter((x) => x.id !== pl.id)))}>
                      <Icone nom="fermer" taille={14} couleur="#fff" epaisseur={3} />
                    </button>
                    {d.tailles.length > 1 && (
                      <span className="menu-verre flex rounded-full p-[3px] gap-[2px]">
                        {d.tailles.map((t) => (
                          <button key={t} className="border-0 rounded-full w-8 h-7 text-[11.5px] font-bold p-0" style={{ background: pl.taille === t ? 'var(--bouton)' : 'transparent', color: pl.taille === t ? 'var(--bouton-texte)' : 'var(--texte)' }} onClick={() => (jouer('tick'), setPlaces((p) => p.map((x) => (x.id === pl.id ? { ...x, taille: t } : x))))} aria-label={`Largeur ${t} colonne${t > 1 ? 's' : ''}`}>
                            {['S', 'M', 'L'][t - 1]}
                          </button>
                        ))}
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence>
        {galerie && (
          <Modale titre="Ajouter un widget" fermer={() => setGalerie(false)} largeur={620}>
            <div className="grid grid-cols-2 gap-2">
              {CATALOGUE.map((w) => {
                const deja = places.some((p) => p.id === w.id)
                return (
                  <button
                    key={w.id}
                    disabled={deja}
                    className="border-0 rounded-2xl p-3 flex items-center gap-3 text-left"
                    style={{ background: 'var(--piste)', opacity: deja ? 0.45 : 1 }}
                    onClick={() => {
                      jouer('coche')
                      setPlaces((p) => [{ id: w.id, taille: w.taille }, ...p])
                      setGalerie(false)
                    }}
                  >
                    <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-none" style={{ background: 'color-mix(in srgb, var(--accent) 14%, transparent)' }}>
                      <Icone nom={w.icone} taille={18} couleur="var(--accent)" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold">{w.nom}</span>
                      <span className="block text-[12px]" style={{ color: 'var(--texte2)' }}>
                        {deja ? 'Déjà sur l’accueil' : w.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </Modale>
        )}
      </AnimatePresence>
    </div>
  )
}
