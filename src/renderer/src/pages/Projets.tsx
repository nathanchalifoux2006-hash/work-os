// Onglet Projets : liste, archive, projets récents détectés, création.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { Modale } from '../composants/Modale'
import { CarteProjet } from '../accueil/ProjetsEnCours'
import { ProjetDetail } from './ProjetDetail'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, toast, useMagasin } from '../lib/store'
import { COULEURS_PROJET, rechargerProjets, useProjets } from '../lib/projets'
import type { ProjetRecent } from '../../../shared/types'

const NOMS_LOGICIELS: Record<string, string> = { unreal: 'Unreal Engine', uefn: 'UEFN', blender: 'Blender', premiere: 'Premiere Pro', aftereffects: 'After Effects', photoshop: 'Photoshop', resolve: 'DaVinci Resolve' }

export function Projets() {
  const projets = useProjets()
  const ouvert = useMagasin((e) => e.projetOuvert)
  const [archive, setArchive] = useState(false)
  const [creation, setCreation] = useState<Partial<ProjetRecent> | null>(null)
  const [recents, setRecents] = useState<ProjetRecent[]>([])

  useEffect(() => {
    api('projets:recents').then((r) => r && setRecents(r)).catch(() => {})
  }, [projets.length])

  const p = projets.find((x) => x.id === ouvert)
  if (p) return <ProjetDetail p={p} retour={() => maj({ projetOuvert: null })} />

  const liste = projets.filter((x) => x.archive === archive)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="m-0 text-[40px] font-bold" style={{ letterSpacing: '-0.035em' }}>
            Projets
          </h1>
          <p className="m-0 mt-1 text-[15px]" style={{ color: 'var(--texte2)' }}>
            Lance tes projets d’un clic et suis leurs tâches.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-verre souleve h-11 px-5 text-[14px]" onClick={() => (jouer('onglet'), setArchive((a) => !a))}>
            {archive ? 'Projets en cours' : `Archive (${projets.filter((x) => x.archive).length})`}
          </button>
          <button className="btn-noir souleve h-11 px-5 text-[14px] flex items-center gap-2" onClick={() => (jouer('pop'), setCreation({}))}>
            <Icone nom="plus" taille={16} couleur="currentColor" /> Nouveau projet
          </button>
        </div>
      </div>

      {!archive && recents.length > 0 && (
        <Verre rayon={26} className="p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Icone nom="etincelle" taille={16} couleur="#8B5CF6" />
            <h2 className="m-0 text-[16px] font-bold">Projets récents trouvés sur ton PC</h2>
          </div>
          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {recents.slice(0, 5).map((r) => (
                <motion.div key={r.chemin} layout exit={{ opacity: 0, x: 20 }} className="flex items-center gap-3 rounded-2xl px-3 py-2" style={{ background: 'var(--piste)' }}>
                  <Icone nom="fichier" taille={16} couleur="var(--texte2)" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold truncate">{r.nom}</div>
                    <div className="text-[12px] truncate" style={{ color: 'var(--texte2)' }}>
                      {NOMS_LOGICIELS[r.logiciel] ?? r.logiciel} · {r.chemin}
                    </div>
                  </div>
                  <span className="text-[13px] whitespace-nowrap" style={{ color: 'var(--texte2)' }}>
                    Ajouter ce projet ?
                  </span>
                  <button className="btn-noir souleve h-9 px-4 text-[13px]" onClick={() => setCreation(r)}>
                    Oui
                  </button>
                  <button
                    className="btn-verre souleve h-9 px-4 text-[13px]"
                    onClick={async () => {
                      await api('projets:ignorer-recent', r.chemin)
                      setRecents((x) => x.filter((y) => y.chemin !== r.chemin))
                    }}
                  >
                    Non
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Verre>
      )}

      {liste.length === 0 ? (
        <Verre rayon={26} className="p-8 text-center text-[15px]" style={{ color: 'var(--texte2)' }}>
          {archive ? 'Aucun projet archivé. Les projets terminés arrivent ici.' : 'Aucun projet en cours. Crée-en un avec « Nouveau projet ».'}
        </Verre>
      ) : (
        <div className="grid gap-[14px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
          {liste.map((x) => (
            <CarteProjet key={x.id} p={x} ouvrir={() => (jouer('whoosh'), maj({ projetOuvert: x.id }))} />
          ))}
        </div>
      )}

      <AnimatePresence>{creation && <CreationProjet depart={creation} fermer={() => setCreation(null)} />}</AnimatePresence>
    </div>
  )
}

function CreationProjet({ depart, fermer }: { depart: Partial<ProjetRecent>; fermer: () => void }) {
  const scan = useMagasin((e) => e.scan)
  const [nom, setNom] = useState(depart.nom ?? '')
  const [couleur, setCouleur] = useState(COULEURS_PROJET[Math.floor(Math.random() * COULEURS_PROJET.length)])
  const [logiciel, setLogiciel] = useState(depart.logiciel ?? '')
  const [fichier, setFichier] = useState(depart.chemin ?? '')
  const installes = (scan?.logiciels ?? []).filter((l) => l.installe && !l.aliasDe && l.typeCible !== 'web')

  async function choisir(dossier: boolean) {
    const f = await api('choisir-fichier', { titre: dossier ? 'Choisis le dossier du projet' : 'Choisis le fichier du projet', dossier })
    if (f?.[0]) {
      setFichier(f[0])
      if (!nom) setNom(f[0].split('\\').pop()!.replace(/\.[^.]+$/, ''))
      const ext = f[0].split('.').pop()?.toLowerCase()
      const auto: Record<string, string> = { uproject: 'unreal', uefnproject: 'uefn', blend: 'blender', prproj: 'premiere', aep: 'aftereffects', psd: 'photoshop', kra: 'krita', spp: 'substancepainter', drp: 'resolve' }
      if (ext && auto[ext] && !logiciel) setLogiciel(auto[ext])
    }
  }

  async function creer() {
    const id = await api('projets:creer', { nom, couleur, logiciel: logiciel || null, fichiers: fichier ? [fichier] : [] })
    jouer('succes')
    toast(`Projet « ${nom} » créé`, 'succes')
    await rechargerProjets()
    fermer()
    maj({ projetOuvert: id })
  }

  return (
    <Modale titre="Nouveau projet" fermer={fermer} largeur={480}>
      <input className="champ" autoFocus value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom du projet" aria-label="Nom du projet" />
      <div className="flex gap-2 flex-wrap" role="radiogroup" aria-label="Couleur">
        {COULEURS_PROJET.map((c) => (
          <button key={c} aria-label={c} aria-checked={c === couleur} role="radio" onClick={() => setCouleur(c)} className="w-8 h-8 rounded-full border-0 p-0" style={{ background: c, boxShadow: c === couleur ? `0 0 0 3px var(--fond), 0 0 0 5px ${c}` : 'none' }} />
        ))}
      </div>
      <select className="champ" value={logiciel} onChange={(e) => setLogiciel(e.target.value)} aria-label="Logiciel principal">
        <option value="">Logiciel principal…</option>
        {installes.map((l) => (
          <option key={l.id} value={l.id}>
            {l.nom}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <button className="btn-verre souleve h-11 px-4 text-[13px] flex-1 flex items-center gap-2 justify-center min-w-0" onClick={() => choisir(false)}>
          <Icone nom="fichier" taille={15} /> <span className="truncate">{fichier ? fichier.split('\\').pop() : 'Fichier à lancer'}</span>
        </button>
        <button className="btn-verre souleve h-11 px-4 text-[13px] flex items-center gap-2" onClick={() => choisir(true)}>
          <Icone nom="dossier" taille={15} /> Dossier
        </button>
      </div>
      <button className="btn-noir souleve h-11 text-[14px]" disabled={!nom.trim()} style={{ opacity: nom.trim() ? 1 : 0.4 }} onClick={creer}>
        Créer le projet
      </button>
    </Modale>
  )
}
