// Panneaux intégrés à droite : Musique (Spotify, Apple Music, YouTube Music…) et Messages (Instagram sans Reels, Snapchat…).
// Comme pour les IA : les services tournent DANS WorkOS, avec leur session gardée (connexion une seule fois).
// Les pages restent chargées quand le panneau est fermé : la musique continue de jouer.

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Icone } from './Icone'
import { api, initiales } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin } from '../lib/store'

interface Service {
  id: string
  nom: string
  sousTitre?: string
  url?: string
  web?: string
  couleur: string
  logo?: string
  logoFichier?: string
}

type WebView = HTMLElement & { reload: () => void; loadURL: (u: string) => Promise<void> }

const CONFIG = {
  musique: { titre: 'Musique', config: 'musique', partition: 'persist:musique', icone: 'note' },
  messages: { titre: 'Messages', config: 'messages', partition: 'persist:messages', icone: 'message' }
} as const

function Panneau({ type, ouvert }: { type: 'musique' | 'messages'; ouvert: boolean }) {
  const c = CONFIG[type]
  const [services, setServices] = useState<Service[]>([])
  const choisi = useMagasin((e) => e.ongletPanneau[type])
  const [charges, setCharges] = useState<Set<string>>(new Set())
  const vues = useRef(new Map<string, WebView>())
  const actif = choisi ?? services[0]?.id

  useEffect(() => {
    api('config', c.config).then(async (cfg) => {
      const liste: Service[] = cfg?.services ?? []
      for (const s of liste) (s as any).logoCouleur = await api('logo:couleur', s.id).catch(() => undefined)
      setServices(liste)
    })
  }, [])

  useEffect(() => {
    if (ouvert && actif) setCharges((x) => (x.has(actif) ? x : new Set([...x, actif])))
  }, [ouvert, actif])

  const s = services.find((x) => x.id === actif)
  return (
    <motion.div
      className="verre fixed z-[58] flex flex-col"
      style={{ right: 24, top: 96, bottom: 24, width: 'min(560px, 46vw)', borderRadius: 28, background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))', backdropFilter: 'blur(26px) saturate(180%)', pointerEvents: ouvert ? 'auto' : 'none' }}
      initial={false}
      animate={ouvert ? { x: 0, opacity: 1 } : { x: 620, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      aria-hidden={!ouvert}
    >
      <div className="flex items-center gap-2 px-4 pt-4 pb-2">
        <Icone nom={c.icone} taille={18} couleur="var(--accent)" />
        <h2 className="m-0 text-[17px] font-bold">{c.titre}</h2>
        {s?.sousTitre && (
          <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
            · {s.sousTitre}
          </span>
        )}
        <div className="ml-auto flex gap-1">
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Recharger" title="Recharger" onClick={() => actif && vues.current.get(actif)?.reload()}>
            <Icone nom="rafraichir" taille={13} />
          </button>
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Fermer le panneau" title="Fermer (la musique continue)" onClick={() => (jouer('whoosh'), maj({ panneau: null }))}>
            <Icone nom="fermer" taille={13} />
          </button>
        </div>
      </div>
      <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
        {services.map((x) => (
          <button
            key={x.id}
            title={x.sousTitre ? `${x.nom} — ${x.sousTitre}` : x.nom}
            className="flex-none border-0 rounded-full h-9 pl-1 pr-3 flex items-center gap-2 text-[12px]"
            style={{ background: x.id === actif ? 'var(--bouton)' : 'var(--piste)', color: x.id === actif ? 'var(--bouton-texte)' : 'var(--texte)', fontWeight: x.id === actif ? 600 : 500 }}
            onClick={() => (jouer('onglet'), maj((e) => ({ ongletPanneau: { ...e.ongletPanneau, [type]: x.id } })))}
          >
            <span className="w-7 h-7 rounded-full flex items-center justify-center overflow-hidden" style={{ background: (x as any).logoCouleur ? '#fff' : x.couleur }}>
              {(x as any).logoCouleur ? <img src={(x as any).logoCouleur} alt="" className="w-5 h-5 object-contain" /> : <span className="text-[10px] font-bold text-white">{initiales(x.nom)}</span>}
            </span>
            {x.nom}
          </button>
        ))}
      </div>
      <div className="relative flex-1 mx-3 mb-3 rounded-[20px] overflow-hidden" style={{ background: '#fff' }}>
        {services
          .filter((x) => charges.has(x.id))
          .map((x) => (
            <webview
              key={x.id}
              ref={(el: any) => el && vues.current.set(x.id, el)}
              src={x.url ?? x.web}
              partition={c.partition}
              allowpopups={true}
              style={{ position: 'absolute', inset: 0, visibility: x.id === actif ? 'visible' : 'hidden' }}
            />
          ))}
      </div>
    </motion.div>
  )
}

export function PanneauxLateraux() {
  const panneau = useMagasin((e) => e.panneau)
  const [vus, setVus] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (panneau) setVus((v) => (v.has(panneau) ? v : new Set([...v, panneau])))
  }, [panneau])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && panneau && maj({ panneau: null })
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [panneau])
  return (
    <>
      {vus.has('musique') && <Panneau type="musique" ouvert={panneau === 'musique'} />}
      {vus.has('messages') && <Panneau type="messages" ouvert={panneau === 'messages'} />}
    </>
  )
}
