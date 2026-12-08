// Fenêtres secondaires : mini-barre flottante (#/minibarre) et panneau IA détaché (#/ia).

import { useEffect, useState } from 'react'
import { api, ecouter, formatMinuteur } from './lib/api'
import { jouer, reglerSons } from './lib/sons'
import { maj, useMagasin } from './lib/store'
import { Icone, LogoWorkOS } from './composants/Icone'
import { ControlesMedia } from './accueil/MusiqueAmbiance'
import { PanneauIA } from './ia/PanneauIA'
import { Dock } from './Dock'

function useEtatPartage() {
  useEffect(() => {
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme, modeDev: i.modeDev }))
    const off = [ecouter('etat', (e) => maj({ etat: e })), ecouter('reglages', (r) => maj({ reglages: r }))]
    return () => off.forEach((f) => f())
  }, [])
  const r = useMagasin((e) => e.reglages)
  useEffect(() => reglerSons(r.sons?.volumeInterface ?? 0.35, !!r.sons?.muet), [r.sons])
}

const pasGlisser = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

function MiniBarre() {
  useEtatPartage()
  const p = useMagasin((e) => e.etat?.pomodoro)
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const nuit = useMagasin((e) => e.etat?.nuitActive)
  const [reduite, setReduite] = useState(false)

  function reduire(r: boolean) {
    jouer('whoosh')
    setReduite(r)
    api('minibarre:reduire', r)
  }

  const couleur = p?.phase === 'travail' ? '#2F6BFF' : '#10B981'
  const capsule: React.CSSProperties = {
    WebkitAppRegion: 'drag',
    height: 52,
    margin: 6,
    borderRadius: 999,
    background: 'linear-gradient(165deg, rgba(255,255,255,.86), rgba(255,255,255,.66))',
    border: '1px solid rgba(255,255,255,.9)',
    boxShadow: 'inset 0 1px 0 #fff, 0 8px 24px -10px rgba(30,45,90,.35)',
    backdropFilter: 'blur(20px) saturate(180%)',
    filter: nuit ? 'sepia(.15)' : undefined
  } as React.CSSProperties

  if (reduite)
    return (
      <div className="flex items-center gap-2 px-2" style={capsule}>
        <button className="border-0 bg-transparent p-0" style={pasGlisser} aria-label="Agrandir la mini-barre" onClick={() => reduire(false)}>
          <LogoWorkOS taille={34} />
        </button>
        <span className="text-[16px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: couleur }}>
          {p ? formatMinuteur(p.restant) : '--:--'}
        </span>
      </div>
    )

  return (
    <div className="flex items-center gap-3 pl-2 pr-3 text-[#0F1424]" style={capsule}>
      <button className="border-0 bg-transparent p-0 flex items-center gap-2" style={pasGlisser} title="Revenir à l’accueil (Ctrl+Maj+Espace)" onClick={() => (jouer('pop'), api('accueil'))}>
        <LogoWorkOS taille={36} />
        <span className="text-[13px] font-semibold">Accueil</span>
      </button>
      <span className="flex-1 min-w-0 truncate text-[13px]" style={{ color: '#5B6478' }} title={objectif}>
        {objectif ? (
          <>
            <Icone nom="cible" taille={13} couleur="#5B6478" className="inline -mt-[2px] mr-1" />
            {objectif}
          </>
        ) : (
          'Pas d’objectif'
        )}
      </span>
      {p && (
        <button
          className="border-0 rounded-full flex items-center gap-2 h-9 px-3"
          style={{ ...pasGlisser, background: 'rgba(15,20,36,.06)' }}
          title={p.enCours ? 'Mettre le pomodoro en pause' : 'Démarrer le pomodoro'}
          onClick={() => (jouer('pop'), api(p.enCours ? 'pomo:pause' : 'pomo:demarrer'))}
        >
          <Icone nom={p.enCours ? 'pause' : 'lecture'} taille={12} couleur={couleur} epaisseur={2.6} />
          <span className="text-[15px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: couleur }}>
            {formatMinuteur(p.restant)}
          </span>
        </button>
      )}
      <div style={pasGlisser}>
        <ControlesMedia taille={34} />
      </div>
      <button className="border-0 bg-transparent p-1" style={pasGlisser} aria-label="Réduire en pastille" title="Réduire en pastille" onClick={() => reduire(true)}>
        <Icone nom="retour" taille={15} couleur="#5B6478" />
      </button>
      <button className="border-0 bg-transparent p-1" style={pasGlisser} aria-label="Cacher la mini-barre" title="Cacher (elle revient au prochain changement de fenêtre)" onClick={() => api('minibarre:cacher')}>
        <Icone nom="fermer" taille={14} couleur="#5B6478" />
      </button>
    </div>
  )
}

export function Vues({ vue }: { vue: string }) {
  useEffect(() => {
    document.documentElement.classList.add('vue-secondaire')
  }, [])
  if (vue === 'minibarre') return <MiniBarre />
  if (vue === 'dock') return <Dock />
  if (vue === 'ia') return <IAFlottant />
  return null
}

function IAFlottant() {
  useEtatPartage()
  return (
    <div className="verre h-screen" style={{ borderRadius: 24, background: 'linear-gradient(165deg, rgba(255,255,255,.92), rgba(240,243,250,.86))', overflow: 'hidden' }}>
      <PanneauIA flottant />
    </div>
  )
}
