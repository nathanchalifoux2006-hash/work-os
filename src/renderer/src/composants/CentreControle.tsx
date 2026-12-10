// Centre de contrôle : son, réseau, batterie, mode nuit, thème, réglages et alimentation.

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Curseur } from './Verre'
import { Icone } from './Icone'
import { api, ecouter } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin } from '../lib/store'
import type { useEtatSysteme } from './BarreHaut'

type Sys = ReturnType<typeof useEtatSysteme>

export function CentreControle({ sys, fermer, quitter, ouvrirReglages, basculerNuit, integre }: { sys: Sys; fermer: () => void; quitter: () => void; ouvrirReglages: () => void; basculerNuit: () => void; integre?: boolean }) {
  const nuit = useMagasin((e) => e.etat?.nuitActive)
  const palettes = useMagasin((e) => e.theme?.palettes)
  const palette = useMagasin((e) => e.reglages.palette ?? 'verre')
  const sonsMuets = useMagasin((e) => !!e.reglages.sons?.muet)
  const [confirmer, setConfirmer] = useState<string | null>(null)
  // Rendu hors de la barre (portail) : un verre dans un verre ne se floute pas dans Chromium.
  const [pos] = useState(() => {
    const r = document.querySelector('[aria-label="Centre de contrôle"]')?.getBoundingClientRect()
    return r ? { top: r.bottom + 12, right: Math.max(12, window.innerWidth - r.right) } : { top: 90, right: 24 }
  })
  const son = sys.s?.son
  const reseau = sys.s?.reseau

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer()
    if (integre) {
      // fenêtre flottante (barre du bas) : elle se ferme d'elle-même quand on clique ailleurs
      window.addEventListener('keydown', k)
      return () => window.removeEventListener('keydown', k)
    }
    const clic = (e: MouseEvent) => !(e.target as HTMLElement).closest('[data-centre]') && !(e.target as HTMLElement).closest('[aria-label="Centre de contrôle"]') && fermer()
    window.addEventListener('keydown', k)
    window.addEventListener('mousedown', clic)
    return () => {
      window.removeEventListener('keydown', k)
      window.removeEventListener('mousedown', clic)
    }
  }, [])

  async function alimentation(a: string) {
    if (a !== 'verrouiller' && confirmer !== a) return setConfirmer(a)
    jouer('whoosh')
    await api('systeme:alimentation', a)
  }

  const tuile = (actif: boolean): React.CSSProperties => ({ background: actif ? 'var(--accent)' : 'var(--piste)', color: actif ? '#fff' : 'var(--texte)' })
  const liste = Object.entries(palettes ?? {}).filter(([k]) => !k.startsWith('_')) as [string, any][]

  const contenu = (
    <motion.div
      data-centre
      className={integre ? 'p-4 flex flex-col gap-4' : 'verre fixed z-[80] p-4 flex flex-col gap-4'}
      style={
        integre
          ? { background: 'color-mix(in srgb, var(--fond) 38%, transparent)' }
          : { top: pos.top, right: pos.right, transformOrigin: 'top right', width: 360, maxHeight: `calc(100vh - ${pos.top + 16}px)`, overflowY: 'auto', borderRadius: 26, background: 'linear-gradient(165deg, color-mix(in srgb, var(--fond) 62%, transparent), color-mix(in srgb, var(--fond) 78%, transparent))', backdropFilter: 'blur(40px) saturate(190%)' }
      }
      initial={integre ? false : { opacity: 0, y: -10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: integre ? 14 : -10, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <div className="grid grid-cols-2 gap-2">
        <button className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left" style={tuile(!!reseau?.internet)} onClick={() => api('systeme:reseau-parametres')} title="Paramètres réseau de Windows">
          <Icone nom={reseau?.type === 'wifi' ? 'wifi' : 'reseau'} taille={18} couleur="currentColor" />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold truncate">{reseau?.type === 'wifi' ? reseau.nom || 'Wi-Fi' : reseau?.type === 'ethernet' ? 'Ethernet' : 'Hors ligne'}</span>
            <span className="block text-[11px] opacity-80">{reseau?.internet ? (reseau.signal ? `Connecté · ${reseau.signal} %` : 'Connecté à Internet') : 'Pas d’Internet'}</span>
          </span>
        </button>
        <button className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left" style={tuile(!!nuit)} onClick={() => (jouer('pop'), basculerNuit())}>
          <Icone nom="lune" taille={18} couleur="currentColor" />
          <span>
            <span className="block text-[13px] font-semibold">Mode nuit</span>
            <span className="block text-[11px] opacity-80">{nuit ? 'Activé' : 'Désactivé'}</span>
          </span>
        </button>
        <button
          className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left"
          style={tuile(!sonsMuets)}
          onClick={async () => {
            const r = await api('reglages:modifier', { sons: { muet: !sonsMuets } })
            if (r) maj({ reglages: r })
          }}
        >
          <Icone nom={sonsMuets ? 'muet' : 'etincelle'} taille={18} couleur="currentColor" />
          <span>
            <span className="block text-[13px] font-semibold">Sons WorkOS</span>
            <span className="block text-[11px] opacity-80">{sonsMuets ? 'Coupés' : 'Activés'}</span>
          </span>
        </button>
        {sys.batterie ? (
          <div className="rounded-2xl p-3 flex items-center gap-2" style={tuile(false)}>
            <Icone nom="batterie" taille={18} />
            <span>
              <span className="block text-[13px] font-semibold">{Math.round(sys.batterie.niveau * 100)} %</span>
              <span className="block text-[11px]" style={{ color: 'var(--texte2)' }}>{sys.batterie.charge ? 'En charge' : 'Sur batterie'}</span>
            </span>
          </div>
        ) : (
          <button className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left" style={tuile(false)} onClick={() => (fermer(), ouvrirReglages())}>
            <Icone nom="reglages" taille={18} />
            <span>
              <span className="block text-[13px] font-semibold">Réglages</span>
              <span className="block text-[11px]" style={{ color: 'var(--texte2)' }}>Préférences</span>
            </span>
          </button>
        )}
      </div>

      <CommandesRapides />

      <div className="flex items-center gap-3">
        <button
          className="w-9 h-9 rounded-xl border-0 flex items-center justify-center p-0 flex-none"
          style={{ background: 'var(--piste)' }}
          aria-label={son?.muet ? 'Réactiver le son' : 'Couper le son'}
          onClick={async () => {
            await api('systeme:muet', !son?.muet)
            sys.setS((x: any) => x && { ...x, son: { ...x.son, muet: !son?.muet } })
          }}
        >
          <Icone nom={son?.muet ? 'muet' : 'volume'} taille={16} />
        </button>
        {son && (
          <Curseur
            key={String(Math.round(son.volume * 100))}
            valeur={Math.round(son.volume * 100)}
            couleur="var(--accent)"
            label="Volume"
            className="flex-1"
            onChange={(v) => {
              api('systeme:volume', v / 100)
              sys.setS((x: any) => x && { ...x, son: { volume: v / 100, muet: false } })
            }}
          />
        )}
        <span className="text-[12px] w-9 text-right" style={{ color: 'var(--texte2)', fontVariantNumeric: 'tabular-nums' }}>
          {son ? Math.round(son.volume * 100) : '–'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold" style={{ color: 'var(--texte2)' }}>
          Thème
        </span>
        <div className="flex gap-2 flex-wrap">
          {liste.map(([id, p]) => (
            <button
              key={id}
              title={p.nom}
              aria-label={`Thème ${p.nom}`}
              className="w-8 h-8 rounded-full border-0 p-0"
              style={{ background: `conic-gradient(${p.taches.join(',')}, ${p.taches[0]})`, boxShadow: id === palette ? `0 0 0 2px var(--fond), 0 0 0 4px ${p.accent}` : `inset 0 0 0 1px rgba(0,0,0,.08)` }}
              onClick={async () => {
                jouer('whoosh')
                const r = await api('reglages:modifier', { palette: id })
                if (r) maj({ reglages: r })
              }}
            />
          ))}
        </div>
      </div>

      <AppsEnFond />

      <div className="grid grid-cols-4 gap-2">
        {(
          [
            ['verrouiller', 'cadenas', 'Verrouiller'],
            ['veille', 'lune', 'Veille'],
            ['redemarrer', 'rafraichir', 'Redémarrer'],
            ['eteindre', 'alimentation', 'Éteindre']
          ] as const
        ).map(([a, ic, nom]) => (
          <button
            key={a}
            className="rounded-2xl border-0 py-2 flex flex-col items-center gap-1 text-[11px] font-medium"
            style={{ background: confirmer === a ? '#E8364F' : 'var(--piste)', color: confirmer === a ? '#fff' : 'var(--texte)' }}
            onClick={() => alimentation(a)}
          >
            <Icone nom={ic} taille={17} couleur="currentColor" />
            {confirmer === a ? 'Confirmer ?' : nom}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {sys.batterie && (
          <button className="btn-verre h-10 flex-1 text-[13px] flex items-center justify-center gap-2" onClick={() => (fermer(), ouvrirReglages())}>
            <Icone nom="reglages" taille={15} /> Réglages
          </button>
        )}
        <button className="btn-noir h-10 flex-1 text-[13px] flex items-center justify-center gap-2" onClick={() => (fermer(), quitter())}>
          <Icone nom="sortie" taille={15} couleur="currentColor" /> Quitter WorkOS
        </button>
      </div>
    </motion.div>
  )
  return integre ? contenu : createPortal(contenu, document.body)
}

/** Applis en arrière-plan (Steam, Discord, Epic…) : mémoire prise, fermeture d'un clic, fermeture auto au démarrage. */
function AppsEnFond() {
  const [ouvert, setOuvert] = useState(false)
  const [liste, setListe] = useState<{ id: string; nom: string; ouvert: boolean; memoireMo: number; auto: boolean }[] | null>(null)
  const charger = () => api('appsfond:liste').then(setListe).catch(() => setListe([]))
  useEffect(() => {
    charger()
    return ecouter('flottant:ouvert', () => (setOuvert(false), charger()))
  }, [])
  const actives = (liste ?? []).filter((a) => a.ouvert)
  const total = actives.reduce((s, a) => s + a.memoireMo, 0)
  return (
    <div className="flex flex-col gap-1">
      <button className="border-0 rounded-2xl px-3 py-2 flex items-center gap-2 text-left" style={{ background: 'var(--piste)' }} onClick={() => (jouer('pop'), setOuvert((o) => !o))} aria-expanded={ouvert}>
        <Icone nom="calques" taille={15} />
        <span className="flex-1 text-[13px] font-semibold">Applis en arrière-plan</span>
        <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          {liste === null ? '…' : `${actives.length} · ${total >= 1024 ? (total / 1024).toFixed(1) + ' Go' : total + ' Mo'}`}
        </span>
        <Icone nom={ouvert ? 'haut' : 'bas'} taille={12} />
      </button>
      <AnimatePresence initial={false}>
        {ouvert && (
          <motion.div className="flex flex-col gap-1 overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {(liste ?? []).length === 0 && (
              <span className="text-[12px] px-3 py-1" style={{ color: 'var(--texte2)' }}>
                Rien qui tourne en arrière-plan.
              </span>
            )}
            {(liste ?? []).map((a) => (
              <div key={a.id} className="flex items-center gap-2 px-3 py-1 text-[12.5px]">
                <span className="flex-1 min-w-0 truncate" style={{ opacity: a.ouvert ? 1 : 0.55 }}>
                  {a.nom}
                  <span style={{ color: 'var(--texte2)' }}>{a.ouvert ? ` · ${a.memoireMo} Mo` : ' · fermée'}</span>
                </span>
                <label className="flex items-center gap-1 text-[11px] cursor-pointer" style={{ color: 'var(--texte2)' }} title="La fermer automatiquement quand WorkOS démarre">
                  <input type="checkbox" checked={a.auto} onChange={async (e) => (jouer('tick'), await api('appsfond:auto', a.id, e.target.checked), charger())} />
                  auto
                </label>
                {a.ouvert && (
                  <button
                    className="border-0 rounded-full h-7 px-3 text-[11.5px] font-semibold"
                    style={{ background: 'var(--bouton)', color: 'var(--bouton-texte)' }}
                    onClick={async () => {
                      jouer('whoosh')
                      await api('appsfond:fermer', a.id)
                      setTimeout(charger, 800)
                    }}
                  >
                    Fermer
                  </button>
                )}
              </div>
            ))}
            <button className="self-start border-0 bg-transparent text-[11.5px] px-3 py-1" style={{ color: 'var(--accent)' }} onClick={() => api('appsfond:demarrage-windows')}>
              Choisir les applis qui démarrent avec Windows…
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface Rapides {
  radios: { type: string; actif: boolean; nom: string }[]
  luminosite: number | null
  themeSombre: boolean
}

/**
 * Commandes rapides de Windows, en ronds comme le centre de contrôle de l'iPhone : Bluetooth, Wi-Fi, mode avion,
 * thème sombre, capture, projection, clavier visuel, et la luminosité sur un portable. Plus besoin de quitter WorkOS.
 */
function CommandesRapides() {
  const [r, setR] = useState<Rapides | null>(null)
  const [occupe, setOccupe] = useState<string | null>(null)
  const charger = () => api('systeme:rapides').then(setR).catch(() => setR({ radios: [], luminosite: null, themeSombre: false }))
  useEffect(() => {
    charger()
    // le panneau n'est plus reconstruit à chaque ouverture : on relit l'état (Bluetooth…) à l'ouverture
    return ecouter('flottant:ouvert', charger)
  }, [])
  const radio = (t: string) => r?.radios.find((x) => x.type === t)
  const bt = radio('Bluetooth')
  const wifi = radio('WiFi')
  const avion = !!r && r.radios.length > 0 && r.radios.every((x) => !x.actif)

  async function basculer(id: string, f: () => Promise<unknown>, optimiste: (x: Rapides) => Rapides) {
    jouer('tick')
    setOccupe(id)
    setR((x) => x && optimiste(x))
    await f().catch(() => {})
    setTimeout(() => (charger(), setOccupe(null)), 900)
  }

  const ronds: { id: string; icone: string; nom: string; actif?: boolean; agir: () => void; parametres?: string }[] = []
  if (wifi)
    ronds.push({ id: 'wifi', icone: 'wifi', nom: 'Wi-Fi', actif: wifi.actif, parametres: 'ms-settings:network-wifi', agir: () => basculer('wifi', () => api('systeme:radio', 'WiFi', !wifi.actif), (x) => ({ ...x, radios: x.radios.map((y) => (y.type === 'WiFi' ? { ...y, actif: !wifi.actif } : y)) })) })
  if (bt)
    ronds.push({ id: 'bt', icone: 'bluetooth', nom: 'Bluetooth', actif: bt.actif, parametres: 'ms-settings:bluetooth', agir: () => basculer('bt', () => api('systeme:radio', 'Bluetooth', !bt.actif), (x) => ({ ...x, radios: x.radios.map((y) => (y.type === 'Bluetooth' ? { ...y, actif: !bt.actif } : y)) })) })
  // mode avion : seulement s'il y a du sans-fil réseau (sinon, un PC en Ethernet avec le Bluetooth coupé paraîtrait « en avion »)
  if (wifi || radio('MobileBroadband'))
    ronds.push({ id: 'avion', icone: 'avion', nom: 'Mode avion', actif: avion, parametres: 'ms-settings:network-airplanemode', agir: () => basculer('avion', () => api('systeme:radio', '*', avion), (x) => ({ ...x, radios: x.radios.map((y) => ({ ...y, actif: avion })) })) })
  ronds.push({ id: 'sombre', icone: 'contraste', nom: 'Windows sombre', actif: r?.themeSombre, parametres: 'ms-settings:colors', agir: () => basculer('sombre', () => api('systeme:theme-sombre', !r?.themeSombre), (x) => ({ ...x, themeSombre: !x.themeSombre })) })
  ronds.push({ id: 'capture', icone: 'capture', nom: 'Capture', agir: () => (jouer('pop'), api('systeme:ouvrir', 'capture')) })
  ronds.push({ id: 'projeter', icone: 'ecran', nom: 'Projeter', agir: () => (jouer('pop'), api('systeme:ouvrir', 'projeter')) })
  ronds.push({ id: 'clavier', icone: 'clavier', nom: 'Clavier', agir: () => (jouer('pop'), api('systeme:ouvrir', 'clavier')) })
  ronds.push({ id: 'parametres', icone: 'reglages', nom: 'Windows', agir: () => (jouer('pop'), api('systeme:ouvrir', 'ms-settings:')) })

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-x-2 gap-y-3">
        {ronds.map((c) => (
          <div key={c.id} className="flex flex-col items-center gap-1">
            <motion.button
              className="w-[52px] h-[52px] rounded-full border-0 flex items-center justify-center p-0"
              style={{ background: c.actif ? (c.id === 'avion' ? '#F2701F' : c.id === 'bt' || c.id === 'wifi' ? '#2F6BFF' : 'var(--accent)') : 'var(--piste)', color: c.actif ? '#fff' : 'var(--texte)', opacity: occupe === c.id ? 0.7 : 1 }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.9 }}
              aria-label={c.nom}
              aria-pressed={c.actif}
              title={c.parametres ? `${c.nom} (clic droit : paramètres de Windows)` : c.nom}
              onClick={c.agir}
              onContextMenu={(e) => {
                e.preventDefault()
                if (c.parametres) api('systeme:ouvrir', c.parametres)
              }}
            >
              <Icone nom={c.icone} taille={20} couleur="currentColor" />
            </motion.button>
            <span className="text-[10.5px] font-medium text-center leading-tight" style={{ color: 'var(--texte2)' }}>
              {c.nom}
            </span>
          </div>
        ))}
      </div>
      {r?.luminosite != null && (
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-none" style={{ background: 'var(--piste)' }}>
            <Icone nom="soleil" taille={16} />
          </span>
          <Curseur key={String(r.luminosite)} valeur={r.luminosite} couleur="#E5A50A" label="Luminosité" className="flex-1" onChange={(v) => api('systeme:luminosite', v)} />
        </div>
      )}
    </div>
  )
}
