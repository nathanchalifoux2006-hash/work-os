// « Ouverts en ce moment » (indispensable sans barre des tâches) et favoris épinglés.

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { IconeLogiciel, lancer } from '../composants/Tuile'
import { Icone } from '../composants/Icone'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin } from '../lib/store'
import { couleurDe } from './Categories'

export function useOuverts() {
  useEffect(() => {
    let actif = true
    const charger = async () => {
      if (document.hidden) return
      const r = await api('ouverts').catch(() => null)
      if (actif && r) maj({ ouverts: r })
    }
    charger()
    const t = setInterval(charger, 3000)
    window.addEventListener('focus', charger)
    return () => {
      actif = false
      clearInterval(t)
      window.removeEventListener('focus', charger)
    }
  }, [])
}

export function OuvertsEtFavoris() {
  const ouverts = useMagasin((e) => e.ouverts)
  const scan = useMagasin((e) => e.scan)
  const cats = scan?.categories ?? []
  const favoris = (scan?.logiciels ?? []).filter((l) => l.favori && !l.masque)
  if (ouverts.length === 0 && favoris.length === 0) return null

  return (
    <section className="flex gap-4 flex-wrap">
      {ouverts.length > 0 && (
        <Verre rayon={26} className="p-4 flex flex-col gap-3 flex-1" style={{ minWidth: 280 }}>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: '#10B981', boxShadow: '0 0 0 4px rgba(16,185,129,.18)' }} />
            <h2 className="m-0 text-[16px] font-bold">Ouverts en ce moment</h2>
          </div>
          <div className="flex gap-2 flex-wrap">
            {ouverts.map((o) => {
              const l = scan?.logiciels.find((x) => x.id === o.logicielId)
              if (!l) return null
              return (
                <motion.button
                  key={o.hwnd}
                  data-nav
                  layout
                  className="btn-verre souleve flex items-center gap-2 pl-[6px] pr-4 h-12 text-[13px] max-w-[260px]"
                  onMouseEnter={() => jouer('tick')}
                  onClick={() => {
                    jouer('pop')
                    api('revenir', o.hwnd)
                  }}
                  title={o.titre}
                >
                  <IconeLogiciel l={l} couleur={couleurDe(l, cats)} taille={36} />
                  <span className="truncate text-left">
                    <span className="block font-semibold">{l.nom}</span>
                    <span className="block truncate text-[11px] font-normal" style={{ color: 'var(--texte2)' }}>
                      {o.titre}
                    </span>
                  </span>
                </motion.button>
              )
            })}
          </div>
        </Verre>
      )}
      {favoris.length > 0 && (
        <Verre rayon={26} className="p-4 flex flex-col gap-3" style={{ minWidth: 240 }}>
          <div className="flex items-center gap-2">
            <Icone nom="epingle" taille={15} couleur="#F2701F" />
            <h2 className="m-0 text-[16px] font-bold">Favoris</h2>
          </div>
          <div className="flex gap-3 flex-wrap">
            {favoris.map((l) => (
              <button
                key={l.id}
                data-nav
                className="border-0 bg-transparent p-0 souleve"
                title={l.nom}
                aria-label={l.nom}
                onMouseEnter={() => jouer('tick')}
                onClick={() => {
                  jouer('pop')
                  lancer(l)
                }}
              >
                <IconeLogiciel l={l} couleur={couleurDe(l, cats)} taille={44} />
              </button>
            ))}
          </div>
        </Verre>
      )}
    </section>
  )
}
