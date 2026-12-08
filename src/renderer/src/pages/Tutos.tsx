// Onglet Tutos : recherche YouTube « tutos seulement », historique des tutos regardés, raccourcis vers les docs.

import { useEffect, useState } from 'react'
import { Verre } from '../composants/Verre'
import { RESSOURCES } from '../../../shared/ressources'
import { Icone } from '../composants/Icone'
import { api, formatDuree, formatMinuteur } from '../lib/api'
import { jouer } from '../lib/sons'
import { ouvrirNavigateur, useMagasin } from '../lib/store'

const IDEES = ['Unreal Engine 5 éclairage Lumen', 'UEFN Verse débutant', 'Blender modélisation personnage', 'Niagara VFX tutorial', 'Sequencer cinématique Unreal', 'DaVinci Resolve étalonnage']

export function Tutos() {
  const bloque = useMagasin((e) => e.etat?.youtubeBloqueJusqua ?? 0)
  const [q, setQ] = useState('')
  const [historique, setHistorique] = useState<{ url: string; titre: string; ts: number; secondes: number }[]>([])
  const [sites, setSites] = useState<string[]>([])
  const [formations, setFormations] = useState<{ id: string; nom: string; url: string; description: string; logo?: string }[]>([])
  const [, tick] = useState(0)

  useEffect(() => {
    api('youtube:historique').then((h) => h && setHistorique(h)).catch(() => {})
    api('sites:liste').then((s) => s && setSites(s.autorises)).catch(() => {})
    api('config', 'sites').then(async (c) => {
      const l = c?.formation ?? []
      for (const f of l) f.logo = await api('logo:couleur', f.id).catch(() => undefined)
      setFormations(l)
    })
  }, [])
  useEffect(() => {
    if (bloque < Date.now()) return
    const t = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [bloque])

  const reste = Math.max(0, Math.round((bloque - Date.now()) / 1000))
  const chercher = (s: string) => {
    if (!s.trim()) return
    jouer('whoosh')
    ouvrirNavigateur('https://www.youtube.com/results?search_query=' + encodeURIComponent(s.trim()))
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="m-0 text-[40px] font-bold" style={{ letterSpacing: '-0.035em' }}>
          Tutos
        </h1>
        <p className="m-0 mt-1 text-[15px]" style={{ color: 'var(--texte2)' }}>
          YouTube sans distractions : pas d’accueil, pas de Shorts, pas de commentaires. Les vidéos de divertissement sont bloquées.
        </p>
      </div>

      {reste > 0 ? (
        <Verre rayon={28} className="p-8 flex items-center gap-6">
          <Icone nom="horloge" taille={40} couleur="#E8364F" />
          <div className="flex-1">
            <div className="text-[20px] font-bold">YouTube est en pause</div>
            <div className="text-[14px]" style={{ color: 'var(--texte2)' }}>
              Une vidéo de divertissement a été détectée. Profites-en pour créer ! Retour dans :
            </div>
          </div>
          <span className="text-[44px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: '#E8364F' }}>
            {formatMinuteur(reste)}
          </span>
        </Verre>
      ) : (
        <Verre rayon={28} className="p-6 flex flex-col gap-4">
          <form
            className="flex gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              chercher(q)
            }}
          >
            <div className="champ flex-1 flex items-center gap-3" style={{ borderRadius: 999, padding: '0 18px', height: 54 }}>
              <Icone nom="youtube" taille={22} couleur="#FF0000" />
              <input className="flex-1 bg-transparent border-0 outline-none text-[16px]" style={{ color: 'var(--texte)' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Quel tuto cherches-tu ?" aria-label="Chercher un tuto" autoFocus />
            </div>
            <button className="btn-noir souleve h-[54px] px-8 text-[15px]">Chercher</button>
          </form>
          <div className="flex gap-2 flex-wrap">
            {IDEES.map((i) => (
              <button key={i} className="btn-verre souleve h-9 px-4 text-[13px]" onClick={() => chercher(i)}>
                {i}
              </button>
            ))}
          </div>
        </Verre>
      )}

      {formations.length > 0 && (
        <Verre rayon={28} className="p-6 flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <h2 className="m-0 text-[17px] font-bold">Sites de formation</h2>
            <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              Ouverts dans le navigateur de WorkOS (ta connexion est gardée)
            </span>
          </div>
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {formations.map((f) => (
              <button
                key={f.id}
                className="btn-verre souleve p-3 flex items-center gap-3 text-left"
                style={{ borderRadius: 20 }}
                onMouseEnter={() => jouer('tick')}
                onClick={() => (jouer('whoosh'), ouvrirNavigateur(f.url))}
              >
                <span className="w-12 h-12 flex-none rounded-2xl flex items-center justify-center overflow-hidden" style={{ background: '#fff', boxShadow: '0 6px 14px -8px rgba(30,45,90,.35)' }}>
                  {f.logo ? <img src={f.logo} alt="" className="w-9 h-9 object-contain" /> : <Icone nom="chapeau" taille={22} couleur="var(--accent)" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold truncate">{f.nom}</span>
                  <span className="block text-[12px] leading-tight font-normal" style={{ color: 'var(--texte2)' }}>
                    {f.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Verre>
      )}

      <Verre rayon={28} className="p-6 flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h2 className="m-0 text-[17px] font-bold">Sons, images et textures gratuits</h2>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Ce que tu télécharges apparaît en bas à droite : glisse-le dans ton logiciel ou range-le dans ton projet
          </span>
        </div>
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
          {RESSOURCES.map((r) => (
            <button key={r.id} className="btn-verre souleve p-3 flex items-center gap-3 text-left" style={{ borderRadius: 20 }} onMouseEnter={() => jouer('tick')} onClick={() => (jouer('whoosh'), ouvrirNavigateur(r.url))}>
              <span className="w-10 h-10 flex-none rounded-2xl flex items-center justify-center" style={{ background: r.type === 'son' ? 'rgba(139,92,246,.14)' : r.type === '3d' ? 'rgba(16,185,129,.14)' : 'rgba(79,124,255,.14)' }}>
                <Icone nom={r.type === 'son' ? 'note' : r.type === '3d' ? 'cube' : 'image'} taille={18} couleur={r.type === 'son' ? '#8B5CF6' : r.type === '3d' ? '#10B981' : '#4F7CFF'} />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold truncate">{r.nom}</span>
                <span className="block text-[12px] leading-tight font-normal" style={{ color: 'var(--texte2)' }}>
                  {r.description}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Verre>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))' }}>
        <Verre rayon={26} className="p-5 flex flex-col gap-3">
          <h2 className="m-0 text-[17px] font-bold">Tutos regardés</h2>
          {historique.length === 0 && (
            <span className="text-[14px]" style={{ color: 'var(--texte2)' }}>
              Les tutos que tu regardes apparaîtront ici (et comptent dans tes stats).
            </span>
          )}
          {historique.slice(0, 10).map((h) => (
            <button key={h.url} className="border-0 bg-transparent p-2 rounded-xl text-left flex items-center gap-3" onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--piste)')} onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')} onClick={() => ouvrirNavigateur(h.url)}>
              <Icone nom="lecture" taille={14} couleur="#FF0000" />
              <span className="flex-1 truncate text-[14px]">{h.titre || h.url}</span>
              <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                {formatDuree(h.secondes)}
              </span>
            </button>
          ))}
        </Verre>
        <Verre rayon={26} className="p-5 flex flex-col gap-3">
          <h2 className="m-0 text-[17px] font-bold">Documentation et inspiration</h2>
          <div className="flex gap-2 flex-wrap">
            {sites.map((s) => (
              <button key={s} className="btn-verre souleve h-10 px-4 text-[13px] flex items-center gap-2" onClick={() => ouvrirNavigateur('https://' + s)}>
                <Icone nom="globe" taille={14} /> {s}
              </button>
            ))}
          </div>
        </Verre>
      </div>
    </div>
  )
}
