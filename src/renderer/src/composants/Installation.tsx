// Fenêtre « Installer ce logiciel » : winget (paquet officiel) ou page de téléchargement officielle.

import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Modale } from './Modale'
import { IconeLogiciel, lancer } from './Tuile'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { lire, maj, ouvrirNavigateur, useMagasin } from '../lib/store'
import { couleurDe } from '../accueil/Categories'

export function FenetreInstallation() {
  const id = useMagasin((e) => e.aInstaller)
  return <AnimatePresence>{id && <Contenu key={id} id={id} />}</AnimatePresence>
}

function Contenu({ id }: { id: string }) {
  const scan = useMagasin((e) => e.scan)
  const etat = useMagasin((e) => e.installations[id])
  const l = scan?.logiciels.find((x) => x.id === id)
  const [info, setInfo] = useState<{ winget?: string; page?: string; note?: string } | null | undefined>(undefined)
  const fermer = () => maj({ aInstaller: null })

  useEffect(() => {
    api('installer:infos', id).then(setInfo).catch(() => setInfo(null))
  }, [id])

  useEffect(() => {
    if (etat?.fini) jouer(etat.ok ? 'succes' : 'erreur')
  }, [etat?.fini])

  if (!l) return null
  const cats = scan?.categories ?? []
  const enCours = etat && !etat.fini

  async function winget() {
    jouer('pop')
    maj((e) => ({ installations: { ...e.installations, [id]: { ligne: 'Préparation de l’installation…' } } }))
    await api('installer:winget', id)
  }

  async function page() {
    const url = await api('installer:page', id).catch(() => null)
    if (url) {
      fermer()
      ouvrirNavigateur(url)
    }
  }

  return (
    <Modale titre={`Installer ${l.nom}`} fermer={enCours ? undefined : fermer} largeur={460}>
      <div className="flex items-center gap-4">
        <IconeLogiciel l={l} couleur={couleurDe(l, cats)} taille={64} grise={!etat?.installe} />
        <div className="flex flex-col gap-1 text-[14px]">
          <span className="font-semibold">{l.nomLong ?? l.nom} n’est pas installé sur ton PC.</span>
          <span style={{ color: 'var(--texte2)' }}>{info?.winget ? 'Un paquet officiel existe : WorkOS peut l’installer pour toi.' : 'Ouvre la page officielle pour le télécharger (certains logiciels sont payants ou demandent un compte).'}</span>
        </div>
      </div>

      {info?.note && (
        <div className="text-[13px] rounded-2xl px-4 py-3" style={{ background: 'rgba(47,107,255,.08)', color: 'var(--texte3)' }}>
          {info.note}
        </div>
      )}

      {etat && (
        <div className="flex flex-col gap-2">
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
            <div
              className="h-full rounded-full"
              style={{
                width: etat.fini ? '100%' : `${etat.pourcent ?? 8}%`,
                background: etat.fini && !etat.ok ? '#E8364F' : 'linear-gradient(90deg,#5B9BFF,#1D4ED8)',
                transition: 'width .5s'
              }}
            />
          </div>
          <span className="text-[12px] truncate" style={{ color: 'var(--texte2)' }} aria-live="polite">
            {etat.ligne}
          </span>
          {!etat.fini && (
            <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
              Si Windows demande une autorisation (fenêtre « Contrôle de compte d’utilisateur »), accepte-la pour continuer.
            </span>
          )}
        </div>
      )}

      <div className="flex gap-2 justify-end flex-wrap">
        {info?.page && !enCours && (
          <button className="btn-verre souleve h-11 px-5 text-[14px]" onClick={page}>
            Page officielle
          </button>
        )}
        {etat?.fini && etat.installe ? (
          <button
            className="btn-noir souleve h-11 px-6 text-[14px]"
            onClick={() => {
              fermer()
              const x = useMagasinLire(id)
              if (x) lancer(x)
            }}
          >
            Lancer {l.nom}
          </button>
        ) : info?.winget ? (
          <button className="btn-noir souleve h-11 px-6 text-[14px]" disabled={!!enCours} style={{ opacity: enCours ? 0.5 : 1 }} onClick={winget}>
            {enCours ? 'Installation…' : etat?.fini ? 'Réessayer' : 'Installer'}
          </button>
        ) : null}
        {enCours && (
          <button className="btn-verre souleve h-11 px-5 text-[14px]" onClick={() => api('installer:annuler', id)}>
            Annuler
          </button>
        )}
      </div>
    </Modale>
  )
}

function useMagasinLire(id: string) {
  return lire().scan?.logiciels.find((x) => x.id === id)
}
