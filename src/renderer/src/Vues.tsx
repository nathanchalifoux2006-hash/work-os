// Fenêtres secondaires : barre WorkOS du bas (#/dock) et panneau IA détaché (#/ia).

import { lazy, Suspense, useEffect } from 'react'
import { api, ecouter } from './lib/api'
import { reglerSons } from './lib/sons'
import { maj, useMagasin } from './lib/store'
import { PanneauIA } from './ia/PanneauIA'
import { Dock } from './Dock'
import { Apercus } from './Apercus'
import { Veille } from './Veille'
import { Flottant } from './Flottant'
import { FenetreInternet } from './FenetreInternet'
import { BoosterBarre } from './cartes/BoosterBarre'
import { AlerteAppli } from './AlerteAppli'

// Le déballage 3D (et le moteur three.js) n'est chargé que par la fenêtre de déballage, pas par les autres fenêtres
const Deballage = lazy(() => import('./cartes/Deballage').then((m) => ({ default: m.Deballage })))

function useEtatPartage() {
  useEffect(() => {
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme, modeDev: i.modeDev }))
    const off = [ecouter('etat', (e) => maj({ etat: e })), ecouter('reglages', (r) => maj({ reglages: r }))]
    return () => off.forEach((f) => f())
  }, [])
  const r = useMagasin((e) => e.reglages)
  useEffect(() => reglerSons(r.sons?.volumeInterface ?? 0.35, !!r.sons?.muet), [r.sons])
}

export function Vues({ vue }: { vue: string }) {
  useEffect(() => {
    document.documentElement.classList.add('vue-secondaire')
  }, [])
  if (vue === 'dock') return <Dock />
  if (vue === 'apercu') return <Apercus />
  if (vue === 'veille') return <Veille />
  if (vue === 'flottant') return <Flottant vue={(new URLSearchParams(location.hash.split('?')[1]).get('vue') ?? 'centre') as any} />
  if (vue === 'ia') return <IAFlottant />
  if (vue === 'internet') return <FenetreInternet />
  if (vue === 'deballage')
    return (
      <Suspense fallback={null}>
        <Deballage />
      </Suspense>
    )
  if (vue === 'booster-barre') return <BoosterBarre />
  if (vue === 'alerte-appli') return <AlerteAppli />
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
