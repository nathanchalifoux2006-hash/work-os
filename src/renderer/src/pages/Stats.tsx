// Onglet Stats : tableau de bord du temps de création, score Focus, niveau, badges, historique.

import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Anneau, Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { Plante } from '../composants/Plante'
import { api, formatDuree } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, toast, useMagasin } from '../lib/store'
import { Modale } from '../composants/Modale'
import type { Stats as TStats } from '../../../shared/types'
import { TempsEcran } from '../accueil/TempsEcran'
const Collection = lazy(() => import('../cartes/Collection').then((m) => ({ default: m.Collection })))

type Periode = 'jour' | 'semaine' | 'mois'
const COUL_SCORE = (s: number) => (s >= 67 ? '#10B981' : s >= 34 ? '#E5A50A' : '#E8364F')
const JOURS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']

interface Segment {
  debut: number
  fin: number
  cle: string
  categorie: string
  creation: number
  nom: string
}

export function Stats() {
  const [periode, setPeriode] = useState<Periode>('semaine')
  const [s, setS] = useState<TStats | null>(null)
  const [segments, setSegments] = useState<Segment[]>([])
  const theme = useMagasin((e) => e.theme)
  const objectifH = useMagasin((e) => (e.etat?.session?.objectif?.dureeVisee ?? 180) / 60)

  useEffect(() => {
    api('stats:completes', periode).then(setS).catch(() => {})
    api('stats:journee').then(setSegments).catch(() => {})
  }, [periode])

  if (!s)
    return (
      <div className="text-[15px]" style={{ color: 'var(--texte2)' }}>
        Chargement des statistiques…
      </div>
    )

  const n = s.niveau
  const pctNiveau = (n.xp - n.xpNiveau) / Math.max(1, n.xpSuivant - n.xpNiveau)
  const maxSemaine = Math.max(objectifH * 3600 * 1.3, ...s.semaineJours.map((j) => j.secondes), 1)
  const couleurCat = (c: string) => (c === 'tutos' ? '#FF0000' : c === 'web' ? '#2F6BFF' : c === 'workos' ? '#C3CADB' : c === 'autre' ? '#E1E4EC' : theme?.categories?.[c] ?? '#8B5CF6')

  // Timeline de la journée : de 6 h à minuit
  const debutJ = new Date()
  debutJ.setHours(6, 0, 0, 0)
  const finJ = new Date()
  finJ.setHours(24, 0, 0, 0)
  const span = finJ.getTime() - debutJ.getTime()
  const maintenant = ((Date.now() - debutJ.getTime()) / span) * 100

  // Chaque bloc de la page : on les retire, les réordonne et en ajoute (bouton « Personnaliser »)
  const blocs: Record<string, React.ReactNode> = {
    resume: (
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <Kpi titre="Aujourd’hui" valeur={formatDuree(s.aujourdhui.secondesCreation)} sous={`${s.aujourdhui.pomodoros} pomodoro${s.aujourdhui.pomodoros > 1 ? 's' : ''}`} icone="horloge" couleur="#2F6BFF" />
        <Kpi titre="Cette semaine" valeur={formatDuree(s.semaine)} sous="7 derniers jours" icone="calendrier" couleur="#8B5CF6" />
        <Kpi titre="Ce mois" valeur={formatDuree(s.mois)} sous="30 derniers jours" icone="stats" couleur="#0E9AAE" />
        <Verre rayon={24} className="p-4 flex items-center gap-4">
          <Anneau valeur={s.aujourdhui.score / 100} couleur={COUL_SCORE(s.aujourdhui.score)} taille={64} epaisseur={7}>
            <span className="text-[15px] font-bold">{s.aujourdhui.score}</span>
          </Anneau>
          <div>
            <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              Score Focus
            </div>
            <div className="text-[13px] font-semibold">{s.aujourdhui.score >= 67 ? 'Super concentration !' : s.aujourdhui.score >= 34 ? 'Pas mal, continue' : 'Chaque minute compte'}</div>
          </div>
        </Verre>
        <Verre rayon={24} className="p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(242,112,31,.12)' }}>
            <Icone nom="flamme" taille={30} couleur="#F2701F" />
          </div>
          <div>
            <div className="text-[22px] font-bold">
              {s.serie} jour{s.serie > 1 ? 's' : ''}
            </div>
            <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              Série · record {s.record}
            </div>
          </div>
        </Verre>
      </div>
    ),
    tempsEcran: <TempsEcran periode={periode} />,
    niveau: (
      <Verre rayon={28} className="p-6 flex flex-col gap-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-[22px] font-bold text-white" style={{ background: 'linear-gradient(150deg,#5B9BFF,#1D4ED8)' }}>
            {n.niveau}
          </div>
          <div className="flex-1 min-w-[220px]">
            <div className="text-[18px] font-bold">
              Niveau {n.niveau} · {n.titre}
            </div>
            <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              {n.xp} XP · encore {n.xpSuivant - n.xp} XP pour le niveau {n.niveau + 1}
            </div>
          </div>
          <span className="text-[13px] font-semibold rounded-full px-3 py-1" style={{ color: '#11845A', background: 'rgba(16,185,129,.14)' }}>
            +{s.aujourdhui.xp} XP aujourd’hui
          </span>
        </div>
        <div className="h-3 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
          <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg,#5B9BFF,#1D4ED8)' }} initial={{ width: 0 }} animate={{ width: `${pctNiveau * 100}%` }} transition={{ duration: 1, ease: [0.3, 1.2, 0.45, 1] }} />
        </div>
      </Verre>
    ),
    journee: (
      <Verre rayon={28} className="p-6 flex flex-col gap-3" style={{ height: '100%', minWidth: 0 }}>
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-[17px] font-bold">Ta journée</h2>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            {formatDuree(s.aujourdhui.secondesCreation)} de création
          </span>
        </div>
        <div className="relative h-10 rounded-xl overflow-hidden" style={{ background: 'var(--piste)' }}>
          {segments.map((g, i) => {
            const l = Math.max(0, ((g.debut - debutJ.getTime()) / span) * 100)
            const w = Math.max(0.25, ((g.fin - g.debut) / span) * 100)
            return (
              <motion.div
                key={i}
                title={`${g.nom} · ${formatDuree((g.fin - g.debut) / 1000)}`}
                className="absolute top-[6px] bottom-[6px] rounded-md"
                style={{ left: `${l}%`, width: `${w}%`, background: couleurCat(g.categorie), opacity: g.creation ? 1 : 0.45, transformOrigin: 'left' }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: i * 0.01, duration: 0.5 }}
              />
            )
          })}
          {maintenant > 0 && maintenant < 100 && <div className="absolute top-0 bottom-0 w-[2px]" style={{ left: `${maintenant}%`, background: 'var(--texte)' }} />}
        </div>
        <div className="flex justify-between text-[12px]" style={{ color: 'var(--texte2)' }}>
          {['6 h', '9 h', '12 h', '15 h', '18 h', '21 h', '24 h'].map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        {segments.length === 0 && (
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Lance un logiciel : ta journée se dessine ici.
          </span>
        )}
      </Verre>
    ),
    semaine: (
      <Verre rayon={28} className="p-6 flex flex-col gap-3" style={{ height: '100%' }}>
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-[17px] font-bold">Ta semaine</h2>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Objectif {objectifH} h / jour
          </span>
        </div>
        <div className="relative flex items-end gap-[10px]" style={{ height: 120 }}>
          <div className="absolute left-0 right-0" style={{ bottom: (objectifH * 3600 / maxSemaine) * 120, borderTop: '1px dashed var(--texte2)', opacity: 0.5 }} />
          {s.semaineJours.map((j, i) => {
            const h = Math.max(4, (j.secondes / maxSemaine) * 120)
            const atteint = j.secondes >= objectifH * 3600
            return (
              <motion.div
                key={j.jour}
                title={`${j.jour} · ${formatDuree(j.secondes)}`}
                className="flex-1 rounded-md"
                style={{ background: atteint ? '#10B981' : i === 6 ? '#2F6BFF' : 'rgba(47,107,255,.35)' }}
                initial={{ height: 0 }}
                animate={{ height: h }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 200, damping: 18 }}
              />
            )
          })}
        </div>
        <div className="flex gap-[10px] text-[12px]" style={{ color: 'var(--texte2)' }}>
          {s.semaineJours.map((j, i) => (
            <span key={j.jour} className="flex-1 text-center" style={{ fontWeight: i === 6 ? 700 : 400, color: i === 6 ? 'var(--texte)' : undefined }}>
              {JOURS[new Date(j.jour + 'T12:00').getDay()]}
            </span>
          ))}
        </div>
      </Verre>
    ),
    logiciels: <Barres titre="Par logiciel" donnees={s.parLogiciel} />,
    categories: <Barres titre="Par catégorie" donnees={s.parCategorie} />,
    projets: <Barres titre="Par projet" donnees={s.parProjet} vide="Lance un projet pour suivre son temps." />,
    sites: <Barres titre="Par site" donnees={s.parSite} vide="Le temps passé sur les sites (WorkOS et tes navigateurs) apparaîtra ici." />,
    calendrier: (
      <Verre rayon={28} className="p-6 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-[17px] font-bold">Calendrier de création</h2>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            26 dernières semaines
          </span>
        </div>
        <div className="overflow-x-auto">
          <div className="grid gap-[4px]" style={{ gridTemplateRows: 'repeat(7, 14px)', gridAutoFlow: 'column', gridAutoColumns: '14px' }}>
            {s.calendrier.map((c, i) => {
              const h = c.secondes / 3600
              const niv = h === 0 ? 0 : h < 0.5 ? 1 : h < 1.5 ? 2 : h < 3 ? 3 : 4
              return (
                <motion.div
                  key={c.jour}
                  title={`${c.jour} · ${formatDuree(c.secondes)}`}
                  className="rounded-[4px]"
                  style={{ background: niv === 0 ? 'var(--piste)' : `rgba(16,185,129,${[0, 0.3, 0.5, 0.75, 1][niv]})` }}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.002 }}
                />
              )
            })}
          </div>
        </div>
      </Verre>
    ),
    coffres: <Coffres s={s} />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="m-0 text-[40px] font-bold" style={{ letterSpacing: '-0.035em' }}>
            Stats
          </h1>
          <p className="m-0 mt-1 text-[15px]" style={{ color: 'var(--texte2)' }}>
            Tout reste sur ton PC. Chaque minute de création compte.
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <div className="flex rounded-full p-1" style={{ background: 'var(--piste)' }}>
            {(['jour', 'semaine', 'mois'] as Periode[]).map((p) => (
              <button key={p} className="border-0 rounded-full h-9 px-4 text-[13px]" style={{ background: p === periode ? '#fff' : 'transparent', fontWeight: p === periode ? 600 : 500, color: p === periode ? '#0F1424' : 'var(--texte2)' }} onClick={() => (jouer('onglet'), setPeriode(p))}>
                {p === 'jour' ? 'Aujourd’hui' : p === 'semaine' ? '7 jours' : '30 jours'}
              </button>
            ))}
          </div>
          <button
            className="btn-verre souleve h-10 px-4 text-[13px] flex items-center gap-2"
            onClick={async () => {
              const f = await api('stats:export')
              if (f) toast('Export CSV enregistré', 'succes')
            }}
          >
            <Icone nom="fichier" taille={14} /> Export CSV
          </button>
        </div>
      </div>

      <GrilleStats blocs={blocs} />
    </div>
  )
}


/** Historique des sessions (ouvert depuis sa tuile). */
function Historique({ s }: { s: TStats }) {
  return (
            <div className="flex flex-col gap-3">
        <h2 className="m-0 text-[17px] font-bold">Historique des sessions</h2>
        {s.historique.length === 0 && (
          <span className="text-[14px]" style={{ color: 'var(--texte2)' }}>
            Aucune session pour l’instant.
          </span>
        )}
        <div className="flex flex-col">
          {s.historique.map((h) => (
            <div key={h.id} className="grid items-center gap-3 py-2 text-[14px]" style={{ gridTemplateColumns: '150px 1fr 110px 90px', borderBottom: '1px solid var(--piste)' }}>
              <span style={{ color: 'var(--texte2)' }}>{new Date(h.debut).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span className="truncate">{h.objectif || <i style={{ color: 'var(--texte2)' }}>Sans objectif</i>}</span>
              <span>
                {h.resultat === 'oui' ? '✅ Atteint' : h.resultat === 'partiel' ? '🌗 En partie' : h.resultat === 'non' ? '○ Pas cette fois' : <span style={{ color: 'var(--texte2)' }}>—</span>}
              </span>
              <span className="text-right" style={{ color: 'var(--texte2)' }}>
                {formatDuree(h.duree)}
              </span>
            </div>
          ))}
        </div>
      </div>
  )
}

function Kpi({ titre, valeur, sous, icone, couleur }: { titre: string; valeur: string; sous: string; icone: string; couleur: string }) {
  return (
    <Verre rayon={24} className="p-4 flex items-center gap-4">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: couleur + '1F' }}>
        <Icone nom={icone} taille={26} couleur={couleur} />
      </div>
      <div>
        <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          {titre}
        </div>
        <div className="text-[22px] font-bold tracking-tight">{valeur}</div>
        <div className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          {sous}
        </div>
      </div>
    </Verre>
  )
}

function Barres({ titre, donnees, vide }: { titre: string; donnees: { cle: string; nom: string; secondes: number; couleur: string }[]; vide?: string }) {
  const max = Math.max(1, ...donnees.map((d) => d.secondes))
  return (
    <Verre rayon={28} className="p-6 flex flex-col gap-3 h-full">
      <h2 className="m-0 text-[17px] font-bold">{titre}</h2>
      {donnees.length === 0 && (
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          {vide ?? 'Pas encore de données sur cette période.'}
        </span>
      )}
      {donnees.slice(0, 7).map((d, i) => (
        <div key={d.cle} className="flex flex-col gap-1">
          <div className="flex justify-between text-[13px]">
            <span className="truncate font-medium">{d.nom}</span>
            <span style={{ color: 'var(--texte2)' }}>{formatDuree(d.secondes)}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
            <motion.div className="h-full rounded-full" style={{ background: d.couleur }} initial={{ width: 0 }} animate={{ width: `${(d.secondes / max) * 100}%` }} transition={{ delay: i * 0.06, duration: 0.8, ease: [0.3, 1.2, 0.45, 1] }} />
          </div>
        </div>
      ))}
    </Verre>
  )
}

const RARETES = [
  { id: 'legendaire', nom: 'Légendaires', couleur: '#FF5FD2', medaille: 'medaille-legendaire' },
  { id: 'epique', nom: 'Épiques', couleur: '#8B5CF6', medaille: '' },
  { id: 'rare', nom: 'Rares', couleur: '#2F6BFF', medaille: '' },
  { id: 'commun', nom: 'Communs', couleur: '#8A93A6', medaille: '' }
] as const

const FOND_MEDAILLE: Record<string, string> = {
  commun: 'linear-gradient(150deg,#C9CED8,#8A93A6)',
  rare: 'linear-gradient(150deg,#6FA3FF,#2F6BFF)',
  epique: 'linear-gradient(150deg,#C49BFF,#7C3AED)',
  legendaire: ''
}

function Trophees({ badges }: { badges: TStats['badges'] }) {
  const obtenus = badges.filter((b) => b.obtenu).length
  return (
    <Verre rayon={28} className="p-6 flex flex-col gap-5">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h2 className="m-0 text-[17px] font-bold">Trophées</h2>
        <div className="flex gap-3 text-[12px] font-semibold">
          {RARETES.map((r) => {
            const l = badges.filter((b) => b.rarete === r.id)
            return (
              <span key={r.id} className="flex items-center gap-1" style={{ color: r.couleur }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.id === 'legendaire' ? 'conic-gradient(#ff5f6d,#ffc371,#6bffb8,#4cc9f0,#9b5cff,#ff5f6d)' : r.couleur }} />
                {l.filter((b) => b.obtenu).length}/{l.length}
              </span>
            )
          })}
          <span style={{ color: 'var(--texte2)' }}>
            {obtenus} sur {badges.length}
          </span>
        </div>
      </div>
      {RARETES.map((r) => {
        const l = badges.filter((b) => b.rarete === r.id).sort((a, b) => Number(!!b.obtenu) - Number(!!a.obtenu) || b.progression - a.progression)
        if (!l.length) return null
        return (
          <div key={r.id} className="flex flex-col gap-2">
            <span className="text-[13px] font-bold" style={{ color: r.couleur }}>
              {r.nom}
            </span>
            <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
              {l.map((b) => (
                <div key={b.id} className={`trophee trophee-${b.rarete} ${b.obtenu ? '' : 'trophee-verrouille'} rounded-2xl p-3 flex flex-col items-center gap-2 text-center`} title={b.description}>
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${b.obtenu && b.rarete === 'legendaire' ? 'medaille-legendaire' : ''}`} style={{ background: b.obtenu ? FOND_MEDAILLE[b.rarete] || undefined : 'rgba(91,100,120,.2)' }}>
                    <Icone nom={b.obtenu ? b.icone : b.secret ? 'cadenas' : b.icone} taille={22} couleur={b.obtenu ? '#fff' : 'var(--texte2)'} />
                  </div>
                  <span className="text-[13px] font-semibold leading-tight relative">{b.nom}</span>
                  <span className="text-[11px] leading-tight relative" style={{ color: 'var(--texte2)' }}>
                    {b.description}
                  </span>
                  {!b.obtenu && !b.secret && b.progression > 0 && (
                    <span className="w-full h-1.5 rounded-full overflow-hidden relative" style={{ background: 'var(--piste)' }}>
                      <span className="block h-full rounded-full" style={{ width: `${Math.round(b.progression * 100)}%`, background: r.couleur }} />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </Verre>
  )
}

function ilYa(date: string) {
  const m = Math.round((Date.now() - new Date(date).getTime()) / 60000)
  if (m < 60) return `il y a ${Math.max(1, m)} min`
  const h = Math.round(m / 60)
  if (h < 24) return `il y a ${h} h`
  const j = Math.round(h / 24)
  return j < 30 ? `il y a ${j} j` : new Date(date).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' })
}

function SectionGithub() {
  const [cfg, setCfg] = useState<{ utilisateur: string; jeton: boolean } | null>(null)
  const [d, setD] = useState<any>(null)
  const [erreur, setErreur] = useState('')
  const [nom, setNom] = useState('')
  const [jeton, setJeton] = useState('')
  const [edition, setEdition] = useState(false)
  const [logo, setLogo] = useState<string | undefined>()

  const charger = (forcer = false) =>
    api('github:donnees', forcer)
      .then((x) => (setD(x), setErreur('')))
      .catch((e: Error) => setErreur(e.message))

  useEffect(() => {
    api('logo:couleur', 'github').then(setLogo).catch(() => {})
    api('github:config').then((c) => {
      setCfg(c)
      setNom(c?.utilisateur ?? '')
      if (c?.utilisateur) charger()
    })
  }, [])

  async function enregistrer() {
    try {
      setErreur('')
      const x = await api('github:configurer', nom, jeton || undefined)
      setD(x)
      setCfg({ utilisateur: nom, jeton: cfg?.jeton || !!jeton })
      setJeton('')
      setEdition(false)
      jouer('succes')
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  const jours: { date: string; n: number }[] = d?.jours ?? []
  const max = Math.max(1, ...jours.map((j) => j.n))
  const vert = (n: number) => (n === 0 ? 'var(--piste)' : ['#9BE9A8', '#40C463', '#30A14E', '#216E39'][Math.min(3, Math.floor((n / max) * 4))])

  return (
    <Verre rayon={28} className="p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#fff' }}>
          {logo ? <img src={logo} alt="GitHub" className="w-7 h-7" /> : <Icone nom="code" taille={20} />}
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="m-0 text-[17px] font-bold">GitHub</h2>
          {d && (
            <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              @{d.utilisateur} · {d.total} contributions sur un an {d.prive ? '(dépôts privés compris)' : '(publiques)'}
            </span>
          )}
        </div>
        {d?.avatar && <img src={d.avatar} alt="" className="w-10 h-10 rounded-full" />}
        {cfg?.utilisateur && !edition && (
          <>
            <button className="btn-verre h-9 px-3 text-[12px]" onClick={() => charger(true)}>
              Actualiser
            </button>
            <button className="btn-verre h-9 px-3 text-[12px]" onClick={() => setEdition(true)}>
              Modifier
            </button>
          </>
        )}
      </div>

      {(!cfg?.utilisateur || edition) && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            enregistrer()
          }}
        >
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Entre ton nom d’utilisateur GitHub pour voir tes commits ici. Le jeton est optionnel : il sert seulement à inclure tes dépôts privés (GitHub → Settings → Developer settings → Personal access tokens, droit « read:user » et « repo »). Il est chiffré sur ton PC.
          </span>
          <div className="flex gap-2 flex-wrap">
            <input className="champ flex-1 min-w-[180px] py-2 text-[13px]" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom d’utilisateur GitHub" aria-label="Nom d’utilisateur GitHub" />
            <input className="champ flex-1 min-w-[180px] py-2 text-[13px]" type="password" value={jeton} onChange={(e) => setJeton(e.target.value)} placeholder={cfg?.jeton ? 'Jeton enregistré (laisser vide)' : 'Jeton (optionnel)'} aria-label="Jeton GitHub" />
            <button className="btn-noir souleve h-10 px-4 text-[13px]">Enregistrer</button>
            {cfg?.jeton && (
              <button type="button" className="btn-verre h-10 px-3 text-[12px]" onClick={() => api('github:configurer', nom, null).then((x) => (setD(x), setCfg({ utilisateur: nom, jeton: false })))}>
                Oublier le jeton
              </button>
            )}
          </div>
        </form>
      )}

      {erreur && <span className="text-[13px]" style={{ color: '#C2334D' }}>{erreur}</span>}

      {jours.length > 0 && (
        <div className="overflow-x-auto">
          <div className="grid gap-[3px]" style={{ gridTemplateRows: 'repeat(7, 12px)', gridAutoFlow: 'column', gridAutoColumns: '12px' }}>
            {Array.from({ length: new Date(jours[0].date + 'T12:00').getDay() }, (_, i) => (
              <span key={'v' + i} />
            ))}
            {jours.map((j) => (
              <span key={j.date} title={`${j.date} · ${j.n} contribution${j.n > 1 ? 's' : ''}`} className="rounded-[3px]" style={{ background: vert(j.n) }} />
            ))}
          </div>
        </div>
      )}

      {d?.commits?.length > 0 && (
        <div className="flex flex-col">
          <span className="text-[13px] font-semibold mb-1" style={{ color: 'var(--texte2)' }}>
            Derniers commits
          </span>
          {d.commits.map((c: any) => (
            <div key={c.url} className="flex items-center gap-3 py-2 text-[13px]" style={{ borderBottom: '1px solid var(--piste)' }}>
              <Icone nom="coche" taille={14} couleur="#30A14E" />
              <span className="flex-1 min-w-0 truncate font-medium">{c.message}</span>
              <span className="truncate max-w-[220px]" style={{ color: 'var(--texte2)' }}>
                {c.depot}
              </span>
              <span className="w-[90px] text-right flex-none" style={{ color: 'var(--texte2)' }}>
                {ilYa(c.date)}
              </span>
            </div>
          ))}
        </div>
      )}
      {d && d.commits?.length === 0 && (
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          Aucun commit public trouvé. Ajoute un jeton pour voir les commits de tes dépôts privés.
        </span>
      )}
    </Verre>
  )
}

function Jardin() {
  const [jours, setJours] = useState<{ jour: string; pousses: number; fanees: number }[]>([])
  useEffect(() => {
    api('stats:jardin').then((j) => j && setJours(j)).catch(() => {})
  }, [])
  const pousses = jours.reduce((a, j) => a + j.pousses, 0)
  const fanees = jours.reduce((a, j) => a + j.fanees, 0)
  const plantes = jours.flatMap((j) => [...Array(j.pousses).fill(true), ...Array(j.fanees).fill(false)]).slice(0, 60)
  return (
    <Verre rayon={28} className="p-6 flex flex-col gap-3">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="m-0 text-[17px] font-bold">Ton jardin</h2>
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          {pousses} plante{pousses > 1 ? 's' : ''} sur 30 jours{fanees ? ` · ${fanees} fanée${fanees > 1 ? 's' : ''}` : ''}
        </span>
      </div>
      {plantes.length === 0 ? (
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          Chaque pomodoro sans distraction fait pousser une plante ici.
        </span>
      ) : (
        <div className="flex flex-wrap gap-1 rounded-2xl p-3" style={{ background: 'linear-gradient(180deg, transparent 60%, rgba(34,168,97,.12))' }}>
          {plantes.map((ok, i) => (
            <Plante key={i} progression={1} fanee={!ok} taille={44} />
          ))}
        </div>
      )}
    </Verre>
  )
}

// ---------- Page personnalisable (comme l'accueil) ----------
interface DefBloc {
  id: string
  nom: string
  description: string
  icone: string
  colonnes: number // sur 6
}

export const BLOCS_STATS: DefBloc[] = [
  { id: 'resume', nom: 'Résumé', description: 'Aujourd’hui, semaine, mois, score Focus et série', icone: 'stats', colonnes: 6 },
  { id: 'coffres', nom: 'Trophées, cartes et plus', description: 'Trophées, collection Élan, jardin, GitHub, historique', icone: 'trophee', colonnes: 6 },
  { id: 'tempsEcran', nom: 'Temps d’écran', description: 'Ton temps sur le PC, par appli et par site', icone: 'horloge', colonnes: 6 },
  { id: 'journee', nom: 'Ta journée', description: 'Ta journée heure par heure', icone: 'calendrier', colonnes: 4 },
  { id: 'semaine', nom: 'Ta semaine', description: 'Tes 7 derniers jours et ton objectif', icone: 'stats', colonnes: 2 },
  { id: 'logiciels', nom: 'Par logiciel', description: 'Temps dans chaque logiciel', icone: 'cube', colonnes: 2 },
  { id: 'categories', nom: 'Par catégorie', description: 'Graphisme, audio, dev…', icone: 'calques', colonnes: 2 },
  { id: 'projets', nom: 'Par projet', description: 'Temps sur chaque projet', icone: 'dossier', colonnes: 2 },
  { id: 'sites', nom: 'Par site', description: 'Temps sur chaque site', icone: 'globe', colonnes: 2 },
  { id: 'niveau', nom: 'Niveau et XP', description: 'Ton niveau et l’XP pour le suivant', icone: 'etincelle', colonnes: 6 },
  { id: 'calendrier', nom: 'Calendrier de création', description: 'Les 26 dernières semaines', icone: 'calendrier', colonnes: 6 }
]
const DEFAUT_STATS = ['resume', 'coffres', 'tempsEcran', 'journee', 'semaine', 'logiciels', 'categories', 'projets']

function GrilleStats({ blocs }: { blocs: Record<string, React.ReactNode> }) {
  const enregistre: string[] | undefined = useMagasin((e) => e.reglages.statsBlocs)
  const [ids, setIds] = useState<string[]>(enregistre?.length ? enregistre : DEFAUT_STATS)
  const [edition, setEdition] = useState(false)
  const [galerie, setGalerie] = useState(false)
  const [glisse, setGlisse] = useState<number | null>(null)
  useEffect(() => {
    if (enregistre?.length && !edition) setIds(enregistre)
  }, [enregistre])
  const sauver = (l: string[]) => {
    setIds(l)
    api('reglages:modifier', { statsBlocs: l })
      .then((r) => r && maj({ reglages: r }))
      .catch(() => {})
  }
  function deplacer(de: number, vers: number) {
    if (de === vers) return
    const l = [...ids]
    const [x] = l.splice(de, 1)
    l.splice(vers, 0, x)
    setIds(l)
    setGlisse(vers)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end gap-2 -mt-2">
        <AnimatePresence>
          {edition && (
            <motion.span initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="flex gap-2">
              <button className="btn-verre h-9 px-4 text-[13px] flex items-center gap-1" onClick={() => (jouer('pop'), setGalerie(true))}>
                <Icone nom="plus" taille={14} /> Ajouter
              </button>
              <button className="btn-verre h-9 px-4 text-[13px]" onClick={() => (jouer('tick'), setIds(DEFAUT_STATS))}>
                Par défaut
              </button>
            </motion.span>
          )}
        </AnimatePresence>
        <button
          className={edition ? 'btn-noir h-9 px-4 text-[13px]' : 'btn-verre h-9 px-4 text-[13px] flex items-center gap-1'}
          onClick={() => {
            jouer(edition ? 'coche' : 'pop')
            if (edition) sauver(ids)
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

      <div className="grid gap-5 items-stretch" style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gridAutoFlow: 'row dense' }}>
        {ids.map((id, i) => {
          const d = BLOCS_STATS.find((b) => b.id === id)
          if (!d || !(id in blocs)) return null
          return (
            <motion.div
              key={id}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className="relative min-w-0"
              style={{ gridColumn: `span ${d.colonnes}`, opacity: glisse === i ? 0.6 : 1 }}
              draggable={edition}
              onDragStart={() => (setGlisse(i), jouer('tick'))}
              onDragEnter={() => glisse !== null && deplacer(glisse, i)}
              onDragOver={(e) => edition && e.preventDefault()}
              onDragEnd={() => setGlisse(null)}
            >
              <div className={edition ? 'tremble' : ''} style={{ pointerEvents: edition ? 'none' : 'auto', height: '100%', animationDelay: `${(i % 4) * -0.12}s`, borderRadius: 28, outline: edition ? '2px dashed color-mix(in srgb, var(--texte2) 35%, transparent)' : undefined, outlineOffset: 4 }}>
                {blocs[id]}
              </div>
              <AnimatePresence>
                {edition && (
                  <motion.button
                    className="absolute -top-3 -left-3 z-10 w-8 h-8 rounded-full border-0 flex items-center justify-center p-0 shadow-lg"
                    style={{ background: '#E8364F' }}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    aria-label={`Retirer ${d.nom}`}
                    onClick={() => (jouer('whoosh'), setIds((l) => l.filter((x) => x !== id)))}
                  >
                    <Icone nom="fermer" taille={14} couleur="#fff" epaisseur={3} />
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence>
        {galerie && (
          <Modale titre="Ajouter aux stats" fermer={() => setGalerie(false)} largeur={620}>
            <div className="grid grid-cols-2 gap-2">
              {BLOCS_STATS.map((b) => {
                const deja = ids.includes(b.id)
                return (
                  <button key={b.id} disabled={deja} className="border-0 rounded-2xl p-3 flex items-center gap-3 text-left" style={{ background: 'var(--piste)', opacity: deja ? 0.45 : 1 }} onClick={() => (jouer('coche'), setIds((l) => [...l, b.id]), setGalerie(false))}>
                    <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-none" style={{ background: 'color-mix(in srgb, var(--accent) 14%, transparent)' }}>
                      <Icone nom={b.icone} taille={18} couleur="var(--accent)" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold">{b.nom}</span>
                      <span className="block text-[12px]" style={{ color: 'var(--texte2)' }}>
                        {deja ? 'Déjà affiché' : b.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="m-0 text-[12.5px]" style={{ color: 'var(--texte2)' }}>
              Astuce : sur l’Accueil, « Personnaliser » → « Ajouter un widget » permet aussi d’y mettre ton temps d’écran, tes stats du jour, tes trophées ou ta collection.
            </p>
          </Modale>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---------- Tuiles qui ouvrent trophées, cartes, jardin, GitHub, historique ----------
type Coffre = 'trophees' | 'collection' | 'jardin' | 'github' | 'historique'
const COFFRES: { id: Coffre; nom: string; icone: string; degrade: [string, string] }[] = [
  { id: 'trophees', nom: 'Trophées', icone: 'trophee', degrade: ['#FFD54A', '#F2701F'] },
  { id: 'collection', nom: 'Cartes Élan', icone: 'calques', degrade: ['#C084FC', '#6D28D9'] },
  { id: 'jardin', nom: 'Jardin', icone: 'goutte', degrade: ['#6EE7B7', '#059669'] },
  { id: 'github', nom: 'GitHub', icone: 'code', degrade: ['#94A3B8', '#334155'] },
  { id: 'historique', nom: 'Historique', icone: 'horloge', degrade: ['#7DB4FF', '#1D4ED8'] }
]

/** Une tuile animée : l'icône flotte et brille au survol, un clic ouvre le contenu en grand. */
export function TuileCoffre({ nom, icone, degrade, detail, ouvrir, i = 0 }: { nom: string; icone: string; degrade: [string, string]; detail?: string; ouvrir: () => void; i?: number }) {
  return (
    <motion.button
      className="tuile-coffre relative border-0 p-4 rounded-[24px] flex flex-col items-center gap-2 overflow-hidden"
      style={{ background: 'var(--piste)', color: 'var(--texte)' }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05, type: 'spring', stiffness: 300, damping: 24 }}
      whileHover={{ y: -4, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={() => (jouer('pop'), ouvrir())}
      aria-label={`Ouvrir ${nom}`}
    >
      <span className="tuile-coffre-reflet" aria-hidden />
      <span className="tuile-coffre-icone w-16 h-16 rounded-[20px] flex items-center justify-center" style={{ background: `linear-gradient(150deg, ${degrade[0]}, ${degrade[1]})`, boxShadow: `0 12px 28px -10px ${degrade[1]}` }}>
        <Icone nom={icone} taille={30} couleur="#fff" epaisseur={2.2} />
      </span>
      <span className="text-[14px] font-bold">{nom}</span>
      {detail && (
        <span className="text-[12px] -mt-1" style={{ color: 'var(--texte2)' }}>
          {detail}
        </span>
      )}
    </motion.button>
  )
}

/** Contenu d'un coffre, en grand (fenêtre). */
export function ContenuCoffre({ id, badges, s, fermer }: { id: Coffre; badges?: TStats['badges']; s?: TStats | null; fermer: () => void }) {
  const c = COFFRES.find((x) => x.id === id)!
  return (
    // pas de titre : chaque contenu a déjà le sien
    <Modale fermer={fermer} largeur={1180}>
      {id === 'trophees' && badges && <Trophees badges={badges} />}
      {id === 'collection' && (
        <Suspense fallback={<span style={{ color: 'var(--texte2)' }}>Chargement…</span>}>
          <Collection />
        </Suspense>
      )}
      {id === 'jardin' && <Jardin />}
      {id === 'github' && <SectionGithub />}
      {id === 'historique' && s && <Historique s={s} />}
    </Modale>
  )
}

function Coffres({ s }: { s: TStats }) {
  const [ouvert, setOuvert] = useState<Coffre | null>(null)
  const [cartes, setCartes] = useState<{ differentes: number; total: number } | null>(null)
  useEffect(() => {
    api('cartes:etat').then(setCartes).catch(() => {})
  }, [])
  const obtenus = s.badges.filter((b) => b.obtenu).length
  const detail: Record<Coffre, string> = {
    trophees: `${obtenus} sur ${s.badges.length}`,
    collection: cartes ? `${cartes.differentes} sur ${cartes.total}` : '…',
    jardin: 'Tes plantes',
    github: 'Tes commits',
    historique: `${s.historique.length} session${s.historique.length > 1 ? 's' : ''}`
  }
  return (
    <>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        {COFFRES.map((c, i) => (
          <TuileCoffre key={c.id} i={i} nom={c.nom} icone={c.icone} degrade={c.degrade} detail={detail[c.id]} ouvrir={() => setOuvert(c.id)} />
        ))}
      </div>
      <AnimatePresence>{ouvert && <ContenuCoffre id={ouvert} badges={s.badges} s={s} fermer={() => setOuvert(null)} />}</AnimatePresence>
    </>
  )
}
