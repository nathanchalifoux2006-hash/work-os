// Musique (apps de bureau ou web) + mixeur de sons d'ambiance.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Curseur, Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { ouvrirNavigateur, toast, useMagasin } from '../lib/store'
import { PISTES, reglerVolume, volume, prereglages, appliquerPreregle, enregistrerPreregle, toutCouper, type IdPiste } from '../lib/ambiance'
import type { ServiceMusique } from '../../../shared/types'

export function ControlesMedia({ taille = 44, sombre = true }: { taille?: number; sombre?: boolean }) {
  const lecture = useMagasin((e) => e.etat?.morceau?.lecture)
  const btn = (nom: string, a: string, label: string, principal = false) => (
    <button
      className="souleve rounded-full flex items-center justify-center p-0 border-0 flex-none"
      style={{ width: principal ? taille : taille * 0.8, height: principal ? taille : taille * 0.8, background: principal && sombre ? 'var(--bouton)' : 'var(--piste)' }}
      aria-label={label}
      onClick={() => (jouer('pop'), api('media', a))}
    >
      <Icone nom={nom} taille={principal ? 16 : 14} couleur={principal && sombre ? 'var(--bouton-texte)' : 'currentColor'} epaisseur={2.2} />
    </button>
  )
  return (
    <div className="flex items-center gap-2">
      {btn('precedent', 'prev', 'Morceau précédent')}
      {btn(lecture ? 'pause' : 'lecture', 'play', lecture ? 'Mettre en pause la musique' : 'Lire la musique', true)}
      {btn('suivant', 'next', 'Morceau suivant')}
    </div>
  )
}

export function MusiqueAmbiance() {
  const morceau = useMagasin((e) => e.etat?.morceau)
  const [services, setServices] = useState<ServiceMusique[]>([])
  const [tout, setTout] = useState(false)
  const [nomPreregle, setNomPreregle] = useState('')
  const [version, rafraichir] = useState(0)

  useEffect(() => {
    api('musique:services').then((s) => s && setServices(s)).catch(() => {})
  }, [])

  async function ouvrirService(s: ServiceMusique) {
    jouer('pop')
    const r = await api('musique:lancer', s.id).catch(() => null)
    if (r?.web) {
      if (r.drm) toast(`${s.nom} web peut refuser de lire dans WorkOS (protection anti-copie). L’app de bureau est plus fiable.`, 'info')
      ouvrirNavigateur(r.web)
    } else toast(`${s.nom} s’ouvre…`, 'succes')
  }

  const visibles: IdPiste[] = tout ? PISTES.map((p) => p.id) : ['pluie', 'cafe', 'brun']

  return (
    <Verre as="section" rayon={28} className="p-5 flex flex-col gap-[14px]">
      <h2 className="m-0 text-[17px] font-bold">Musique et ambiance</h2>
      <div className="flex items-center gap-3">
        <div aria-hidden className="w-12 h-12 flex-none rounded-[14px]" style={{ background: 'linear-gradient(135deg,#7AA2FF,#C08BFF)' }} />
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-semibold truncate">{morceau?.titre || 'Rien en lecture'}</div>
          <div className="text-[12px] truncate" style={{ color: 'var(--texte2)' }}>
            {morceau ? [morceau.artiste, nomApp(morceau.app)].filter(Boolean).join(' · ') : 'Lance une app de musique ci-dessous'}
          </div>
        </div>
        <ControlesMedia />
      </div>

      <div className="flex gap-2 flex-wrap">
        {services.map((s) => (
          <button
            key={s.id}
            title={`${s.nom}${s.installe ? '' : ' (version web)'}`}
            aria-label={s.nom}
            className="souleve w-9 h-9 rounded-xl flex items-center justify-center p-0"
            style={{ background: s.installe ? s.couleur : 'var(--piste)', border: '1px solid var(--verre-bord)' }}
            onMouseEnter={() => jouer('tick')}
            onClick={() => ouvrirService(s)}
          >
            {s.logoFichier ? (
              <img src={s.logoFichier} alt="" className="w-[18px] h-[18px]" style={{ filter: s.installe ? 'brightness(0) invert(1)' : 'grayscale(1) opacity(.5)' }} />
            ) : (
              <span className="text-[11px] font-bold" style={{ color: s.installe ? '#fff' : 'var(--texte2)' }}>
                {s.nom.slice(0, 2)}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-[10px]">
        {visibles.map((id) => {
          const p = PISTES.find((x) => x.id === id)!
          return (
            <label key={`${id}-${version}`} className="flex items-center gap-[10px] text-[13px]">
              <span className="w-[92px] truncate" style={{ color: 'var(--texte3)' }}>
                {p.nom}
              </span>
              <Curseur valeur={Math.round(volume(id) * 100)} couleur={p.couleur} onChange={(v) => reglerVolume(id, v / 100)} className="flex-1 min-w-0" label={`Volume ${p.nom}`} />
            </label>
          )
        })}
      </div>

      <AnimatePresence>
        {tout && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex flex-col gap-2 overflow-hidden">
            <span className="text-[12px] font-semibold" style={{ color: 'var(--texte2)' }}>
              Préréglages
            </span>
            <div className="flex gap-2 flex-wrap">
              {prereglages().map((p) => (
                <button
                  key={p.nom}
                  className="btn-verre souleve h-8 px-3 text-[12px]"
                  onClick={async () => {
                    jouer('pop')
                    await appliquerPreregle(p.volumes)
                    rafraichir((x) => x + 1)
                  }}
                >
                  {p.nom}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const nom = nomPreregle.trim()
                if (!nom) return
                enregistrerPreregle(nom)
                toast(`Préréglage « ${nom} » enregistré`, 'succes')
                setNomPreregle('')
                rafraichir((x) => x + 1)
              }}
            >
              <input className="champ flex-1 min-w-0 text-[12px] py-[6px]" value={nomPreregle} onChange={(e) => setNomPreregle(e.target.value)} placeholder="Nom (ex. Pluie de nuit)" aria-label="Nom du préréglage" />
              <button className="btn-verre souleve h-8 px-3 text-[12px]">Enregistrer</button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex justify-between">
        <button className="border-0 bg-transparent p-0 text-[12px] font-medium" style={{ color: 'var(--accent)' }} onClick={() => (jouer('whoosh'), setTout((t) => !t))}>
          {tout ? 'Moins d’ambiances' : 'Toutes les ambiances et préréglages'}
        </button>
        <button
          className="border-0 bg-transparent p-0 text-[12px]"
          style={{ color: 'var(--texte2)' }}
          onClick={async () => {
            await toutCouper()
            setTout(false)
            rafraichir((x) => x + 1)
          }}
        >
          Tout couper
        </button>
      </div>
    </Verre>
  )
}

function nomApp(id: string) {
  if (!id) return ''
  if (/spotify/i.test(id)) return 'Spotify'
  if (/applemusic|apple/i.test(id)) return 'Apple Music'
  if (/deezer/i.test(id)) return 'Deezer'
  if (/tidal/i.test(id)) return 'Tidal'
  if (/amazon/i.test(id)) return 'Amazon Music'
  if (/chrome|msedge|electron|workos/i.test(id)) return 'Web'
  return id.split(/[!.]/)[0]
}
