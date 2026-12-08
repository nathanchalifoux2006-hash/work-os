// Onglet Stats : tableau de bord du temps de création, score Focus, niveau, badges, historique.

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Anneau, Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api, formatDuree } from '../lib/api'
import { jouer } from '../lib/sons'
import { toast, useMagasin } from '../lib/store'
import type { Stats as TStats } from '../../../shared/types'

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

      <Verre rayon={28} className="p-6 flex flex-col gap-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-[22px] font-bold text-white" style={{ background: 'linear-gradient(150deg,#4C82FF,#8B5CF6)' }}>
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
          <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg,#4C82FF,#8B5CF6)' }} initial={{ width: 0 }} animate={{ width: `${pctNiveau * 100}%` }} transition={{ duration: 1, ease: [0.3, 1.2, 0.45, 1] }} />
        </div>
      </Verre>

      <div className="flex flex-wrap gap-5">
        <Verre rayon={28} className="p-6 flex flex-col gap-3" style={{ flex: '999 1 620px', minWidth: 0 }}>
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

        <Verre rayon={28} className="p-6 flex flex-col gap-3" style={{ flex: '1 1 340px' }}>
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
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <Barres titre="Par logiciel" donnees={s.parLogiciel} />
        <Barres titre="Par catégorie" donnees={s.parCategorie} />
        <Barres titre="Par projet" donnees={s.parProjet} vide="Lance un projet pour suivre son temps." />
        <Barres titre="Par site" donnees={s.parSite} vide="Le temps passé dans le navigateur de WorkOS apparaîtra ici." />
      </div>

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

      <Verre rayon={28} className="p-6 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-[17px] font-bold">Badges</h2>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            {s.badges.filter((b) => b.obtenu).length} sur {s.badges.length}
          </span>
        </div>
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {s.badges.map((b) => (
            <div key={b.id} className="rounded-2xl p-3 flex flex-col items-center gap-2 text-center" style={{ background: b.obtenu ? 'linear-gradient(160deg, rgba(255,200,61,.18), rgba(242,112,31,.10))' : 'var(--piste)', opacity: b.obtenu ? 1 : 0.55 }} title={b.description}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: b.obtenu ? 'linear-gradient(150deg,#FFC83D,#F2701F)' : 'rgba(91,100,120,.2)' }}>
                <Icone nom={b.obtenu ? b.icone : 'cadenas'} taille={22} couleur={b.obtenu ? '#fff' : 'var(--texte2)'} />
              </div>
              <span className="text-[13px] font-semibold leading-tight">{b.nom}</span>
              <span className="text-[11px] leading-tight" style={{ color: 'var(--texte2)' }}>
                {b.description}
              </span>
            </div>
          ))}
        </div>
      </Verre>

      <Verre rayon={28} className="p-6 flex flex-col gap-3">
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
      </Verre>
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
    <Verre rayon={28} className="p-6 flex flex-col gap-3">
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
