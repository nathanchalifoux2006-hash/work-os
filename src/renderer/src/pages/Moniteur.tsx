// Moniteur du PC : processeur et mémoire en direct (courbes des 2 dernières minutes), disque, et les applis
// qui consomment le plus. Mesures prises seulement pendant que cette page est ouverte (toutes les 2 s).

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj } from '../lib/store'

interface Proc {
  nom: string
  desc: string
  nb: number
  cpu: number
  ram: number
}

const POINTS = 60 // 60 mesures × 2 s = 2 minutes

function Go(o: number) {
  return (o / 1024 ** 3).toFixed(1).replace('.', ',') + ' Go'
}
function Mo(o: number) {
  return o >= 1024 ** 3 ? Go(o) : Math.round(o / 1024 ** 2) + ' Mo'
}

/** Courbe remplie (dégradé) des dernières mesures, de 0 à 100 %. */
function Courbe({ valeurs, couleur }: { valeurs: number[]; couleur: string }) {
  const id = useMemo(() => 'g' + Math.random().toString(36).slice(2), [])
  const l = 300
  const h = 90
  const pts = valeurs.map((v, i) => [(i / (POINTS - 1)) * l, h - (Math.min(100, v) / 100) * (h - 4) - 2])
  const decal = (POINTS - valeurs.length) * (l / (POINTS - 1))
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + decal).toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${l} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: 90 }} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={couleur} stopOpacity=".35" />
          <stop offset="1" stopColor={couleur} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 50, 75].map((g) => (
        <line key={g} x1="0" x2={l} y1={h - (g / 100) * (h - 4) - 2} y2={h - (g / 100) * (h - 4) - 2} stroke="var(--piste)" strokeWidth="1" />
      ))}
      {pts.length > 1 && (
        <>
          <path d={`${d} L${l} ${h} L${decal} ${h} Z`} fill={`url(#${id})`} />
          <path d={d} fill="none" stroke={couleur} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  )
}

function Carte({ titre, valeur, detail, couleur, valeurs, icone }: { titre: string; valeur: string; detail: string; couleur: string; valeurs: number[]; icone: string }) {
  return (
    <Verre rayon={28} className="p-5 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: couleur + '22' }}>
          <Icone nom={icone} taille={16} couleur={couleur} />
        </span>
        <h2 className="m-0 text-[15px] font-bold">{titre}</h2>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="chiffres text-[36px] font-bold leading-none" style={{ letterSpacing: '-0.03em' }}>
          {valeur}
        </span>
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          {detail}
        </span>
      </div>
      <Courbe valeurs={valeurs} couleur={couleur} />
    </Verre>
  )
}

export function Moniteur() {
  const [cpu, setCpu] = useState<number[]>([])
  const [ram, setRam] = useState<number[]>([])
  const [machine, setMachine] = useState<any>(null)
  const [procs, setProcs] = useState<Proc[]>([])
  const [tri, setTri] = useState<'cpu' | 'ram'>('ram')
  const premier = useRef(true)

  useEffect(() => {
    let vivant = true
    const mesurer = async () => {
      const [r, m, p] = await Promise.all([api('systeme:ressources').catch(() => null), api('moniteur:machine').catch(() => null), api('moniteur:processus').catch(() => null)])
      if (!vivant) return
      if (r && !premier.current) {
        setCpu((v) => [...v, r.cpu].slice(-POINTS))
        setRam((v) => [...v, r.ram].slice(-POINTS))
      }
      premier.current = false
      if (m) setMachine(m)
      if (p) setProcs(p)
    }
    mesurer()
    const t = setInterval(mesurer, 2000)
    return () => {
      vivant = false
      clearInterval(t)
    }
  }, [])

  const liste = [...procs].sort((a, b) => (tri === 'cpu' ? b.cpu - a.cpu : b.ram - a.ram)).slice(0, 14)
  const maxRam = Math.max(1, ...liste.map((p) => p.ram))
  const ramUtilisee = machine ? machine.ramTotale - machine.ramLibre : 0
  const workos = procs.find((p) => /^workos$/i.test(p.nom))
  const windowsRam = procs.filter((p) => /^(svchost|memory compression|system|msmpeng|explorer|dwm|csrss|lsass|services|searchindexer|runtimebroker|wmiprvse|ctfmon|sihost|taskhostw)$/i.test(p.nom)).reduce((s, p) => s + p.ram, 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="m-0 text-[40px] font-bold" style={{ letterSpacing: '-0.035em' }}>
            Moniteur du PC
          </h1>
          <p className="m-0 mt-1 text-[15px]" style={{ color: 'var(--texte2)' }}>
            {machine?.processeur ?? 'Processeur'} · {machine?.coeurs ?? '?'} cœurs · allumé depuis {machine ? Math.floor(machine.demarreDepuis / 3600) + ' h ' + Math.floor((machine.demarreDepuis % 3600) / 60) + ' min' : '…'}
          </p>
        </div>
        <button className="btn-verre h-10 px-4 text-[13px] flex items-center gap-2" onClick={() => (jouer('onglet'), maj({ onglet: 'reglages' }))}>
          <Icone nom="gauche" taille={13} /> Réglages
        </button>
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <Carte titre="Processeur" icone="etincelle" couleur="#4F7CFF" valeur={`${cpu[cpu.length - 1] ?? 0} %`} detail="utilisé" valeurs={cpu} />
        <Carte titre="Mémoire" icone="calques" couleur="#10B981" valeur={`${ram[ram.length - 1] ?? 0} %`} detail={machine ? `${Go(ramUtilisee)} sur ${Go(machine.ramTotale)}` : ''} valeurs={ram} />
        <Verre rayon={28} className="p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#F2701F22' }}>
              <Icone nom="archive" taille={16} couleur="#F2701F" />
            </span>
            <h2 className="m-0 text-[15px] font-bold">Disque C:</h2>
          </div>
          {machine?.disque && (
            <>
              <span className="chiffres text-[36px] font-bold leading-none" style={{ letterSpacing: '-0.03em' }}>
                {Go(machine.disque.libre)}
              </span>
              <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
                libres sur {Go(machine.disque.total)}
              </span>
              <div className="h-3 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
                <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #F2701F, #E8364F)' }} initial={{ width: 0 }} animate={{ width: `${(1 - machine.disque.libre / machine.disque.total) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
              </div>
            </>
          )}
        </Verre>
      </div>

      <Verre rayon={28} className="p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="m-0 text-[17px] font-bold">Ce qui consomme le plus</h2>
          <span className="flex rounded-full p-1" style={{ background: 'var(--piste)' }}>
            {(
              [
                ['ram', 'Mémoire'],
                ['cpu', 'Processeur']
              ] as const
            ).map(([id, nom]) => (
              <button key={id} className="border-0 rounded-full h-8 px-4 text-[12.5px]" style={{ background: tri === id ? 'var(--bouton)' : 'transparent', color: tri === id ? 'var(--bouton-texte)' : 'var(--texte)', fontWeight: tri === id ? 600 : 500 }} onClick={() => (jouer('tick'), setTri(id))}>
                {nom}
              </button>
            ))}
          </span>
        </div>
        <p className="m-0 text-[13px] leading-relaxed" style={{ color: 'var(--texte2)' }}>
          Même quand tu ne fais rien, Windows et ses services gardent de la mémoire ({Go(windowsRam)} ici) : c’est normal, la mémoire libre est utilisée comme cache et rendue dès qu’un logiciel en a besoin.
          {workos ? ` WorkOS lui-même utilise ${Mo(workos.ram)} (musique, messages et IA restent chargés pour s’ouvrir instantanément).` : ''}
        </p>
        <div className="flex flex-col">
          {liste.map((p) => (
            <div key={p.nom} className="flex items-center gap-3 py-2" style={{ borderTop: '1px solid var(--piste)' }}>
              <span className="flex-1 min-w-0">
                <span className="block text-[14px] font-semibold truncate">{p.desc || p.nom}</span>
                <span className="block text-[11.5px] truncate" style={{ color: 'var(--texte2)' }}>
                  {p.nom}.exe{p.nb > 1 ? ` · ${p.nb} processus` : ''}
                </span>
              </span>
              <span className="w-40 h-2 rounded-full overflow-hidden hidden md:block" style={{ background: 'var(--piste)' }}>
                <span className="block h-full rounded-full" style={{ width: `${tri === 'ram' ? (p.ram / maxRam) * 100 : Math.min(100, p.cpu)}%`, background: tri === 'ram' ? '#10B981' : '#4F7CFF', transition: 'width .6s' }} />
              </span>
              <span className="chiffres w-16 text-right text-[13px]" style={{ fontWeight: tri === 'cpu' ? 700 : 400 }}>
                {p.cpu.toFixed(1).replace('.', ',')} %
              </span>
              <span className="chiffres w-20 text-right text-[13px]" style={{ fontWeight: tri === 'ram' ? 700 : 400 }}>
                {Mo(p.ram)}
              </span>
            </div>
          ))}
        </div>
      </Verre>
    </div>
  )
}
