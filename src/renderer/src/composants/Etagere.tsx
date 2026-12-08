// Étagère des téléchargements : ce que tu télécharges (sons, images, textures…) apparaît ici, prêt à servir.
// - glisse-le directement dans ton logiciel (Audition, Premiere, Photoshop, Unreal…)
// - écoute un son avant de l'utiliser
// - « Ranger dans le projet » : il part dans le dossier du projet (Sons, Images ou Ressources)

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone } from './Icone'
import { api, ecouter } from '../lib/api'
import { jouer } from '../lib/sons'
import { toast } from '../lib/store'

interface Telechargement {
  id: number
  nom: string
  chemin: string
  etat: 'debut' | 'progression' | 'fini' | 'echec'
  recu?: number
  total?: number
}

const AUDIO = /\.(mp3|wav|ogg|flac|m4a|aac)$/i
const IMAGE = /\.(png|jpe?g|webp|gif|bmp)$/i

function Ligne({ t, retirer }: { t: Telechargement; retirer: () => void }) {
  const [son, setSon] = useState<HTMLAudioElement | null>(null)
  const [lecture, setLecture] = useState(false)
  const [apercu, setApercu] = useState<string | null>(null)
  const [choix, setChoix] = useState(false)
  const [projets, setProjets] = useState<any[]>([])
  useEffect(() => {
    if (choix) api('projets:liste').then((l) => setProjets((l ?? []).filter((p: any) => !p.archive)))
  }, [choix])

  useEffect(() => {
    if (t.etat === 'fini' && IMAGE.test(t.nom)) api('fichiers:apercu', t.chemin, 96).then(setApercu).catch(() => {})
    return () => son?.pause()
  }, [t.etat])

  async function ecouter() {
    if (son) {
      lecture ? son.pause() : son.play()
      setLecture(!lecture)
      return
    }
    const src = await api('fichiers:dataurl', t.chemin).catch(() => null)
    if (!src) return toast('Aperçu impossible (fichier trop gros ?)', 'info')
    const a = new Audio(src)
    a.onended = () => setLecture(false)
    a.play()
    setSon(a)
    setLecture(true)
  }

  async function ranger(id: number) {
    setChoix(false)
    try {
      const dest = await api('telechargement:ranger', t.chemin, id)
      jouer('coche')
      toast(`Rangé dans le projet : ${dest.split('\\').slice(-2).join('\\')}`, 'succes')
      retirer()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }

  const fini = t.etat === 'fini'
  const pct = Math.round(((t.recu ?? 0) / Math.max(1, t.total ?? 1)) * 100)
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="relative flex items-center gap-3 px-3 py-[10px] text-[13px]"
      style={{ width: 360, borderRadius: 18, background: 'color-mix(in srgb, var(--fond) 84%, transparent)', backdropFilter: 'blur(28px) saturate(180%)', border: '1px solid var(--verre-bord)', boxShadow: '0 16px 40px -18px var(--ombre)', cursor: fini ? 'grab' : 'default' }}
      draggable={fini}
      onDragStart={(e) => {
        if (!fini) return
        e.preventDefault()
        window.workos.glisserFichier?.(t.chemin) // glisser vers un logiciel (glisser-déposer de Windows)
      }}
    >
      <span className="w-11 h-11 rounded-xl flex items-center justify-center flex-none overflow-hidden" style={{ background: 'var(--piste)' }}>
        {apercu ? (
          <img src={apercu} alt="" className="w-full h-full object-cover" draggable={false} />
        ) : AUDIO.test(t.nom) && fini ? (
          <button className="w-full h-full border-0 flex items-center justify-center p-0" style={{ background: 'var(--accent)' }} aria-label={lecture ? 'Pause' : 'Écouter'} onClick={ecouter}>
            <Icone nom={lecture ? 'pause' : 'lecture'} taille={15} couleur="#fff" epaisseur={2.6} />
          </button>
        ) : (
          <Icone nom={AUDIO.test(t.nom) ? 'note' : 'fichier'} taille={18} couleur="var(--texte2)" />
        )}
      </span>
      <div className="flex-1 min-w-0">
        <div className="truncate font-semibold">{t.nom}</div>
        {fini ? (
          <div className="text-[11.5px]" style={{ color: 'var(--texte2)' }}>
            Glisse-le dans ton logiciel
          </div>
        ) : t.etat === 'echec' ? (
          <div className="text-[11.5px]" style={{ color: '#E8364F' }}>
            Échec du téléchargement
          </div>
        ) : (
          <div className="mt-1 h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--accent)', transition: 'width .3s' }} />
          </div>
        )}
      </div>
      {fini && (
        <span className="flex gap-1 flex-none">
          <button className="btn-verre h-8 px-2 text-[11.5px] font-semibold" onClick={() => (jouer('pop'), setChoix((c) => !c))}>
            Ranger
          </button>
          <button className="btn-noir h-8 px-3 text-[11.5px]" onClick={() => api('navigateur:ouvrir-fichier', t.chemin)}>
            Ouvrir
          </button>
        </span>
      )}
      <button className="border-0 bg-transparent p-1 flex-none opacity-60 hover:opacity-100" aria-label="Retirer de la liste" onClick={retirer}>
        <Icone nom="fermer" taille={11} />
      </button>
      <AnimatePresence>
        {choix && (
          <motion.div
            className="absolute right-0 bottom-full mb-2 p-2 flex flex-col gap-1 z-10"
            style={{ width: 260, borderRadius: 16, background: 'color-mix(in srgb, var(--fond) 92%, transparent)', backdropFilter: 'blur(24px)', border: '1px solid var(--verre-bord)', boxShadow: '0 16px 40px -16px var(--ombre)' }}
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <span className="text-[11.5px] font-semibold px-2 pt-1" style={{ color: 'var(--texte2)' }}>
              Ranger dans le projet…
            </span>
            {projets.length === 0 && (
              <span className="text-[12px] px-2 pb-1" style={{ color: 'var(--texte2)' }}>
                Aucun projet. Crée-en un dans Projets.
              </span>
            )}
            {projets.map((p: any) => (
              <button key={p.id} className="border-0 rounded-xl text-left px-2 py-2 text-[13px] flex items-center gap-2" style={{ background: 'transparent' }} onClick={() => ranger(p.id)} onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--piste)')} onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                <span className="w-3 h-3 rounded-full flex-none" style={{ background: p.couleur }} />
                <span className="truncate">{p.nom}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export function Etagere() {
  const [liste, setListe] = useState<Telechargement[]>([])
  useEffect(
    () =>
      ecouter('telechargement', (d: Telechargement) => {
        setListe((l) => {
          const i = l.findIndex((x) => x.id === d.id)
          if (i < 0) return [{ ...d }, ...l].slice(0, 5)
          const n = [...l]
          n[i] = { ...n[i], ...d }
          return n
        })
        if (d.etat === 'fini') jouer('succes')
      }),
    []
  )
  return (
    <div className="fixed right-6 bottom-6 z-[70] flex flex-col-reverse gap-2 items-end pointer-events-none">
      <AnimatePresence>
        {liste.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <Ligne t={t} retirer={() => setListe((l) => l.filter((x) => x.id !== t.id))} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  )
}
