// Écran « Qu'est-ce que tu crées aujourd'hui ? » (au démarrage, ou pour changer d'objectif).

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Respiration } from './Respiration'
import { Verre } from './Verre'
import { Icone } from './Icone'
import { api, rgba } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin, VIDE } from '../lib/store'
import type { ObjectifSession, Projet } from '../../../shared/types'

const DUREES = [30, 60, 120, 180, 240]

export function EcranObjectif({ fin, modification }: { fin: () => void; modification?: boolean }) {
  const cats = useMagasin((e) => e.scan?.categories ?? VIDE)
  const actuel = useMagasin((e) => e.etat?.session?.objectif ?? null)
  const dernier = useMagasin((e) => e.dernierObjectif)
  const depart = modification ? actuel : null
  const [texte, setTexte] = useState(depart?.texte ?? '')
  const [duree, setDuree] = useState<number | undefined>(depart?.dureeVisee)
  const [cat, setCat] = useState<string | undefined>(depart?.categorie)
  const [projetId, setProjetId] = useState<number | undefined>(depart?.projetId)
  const [taches, setTaches] = useState<number[]>(depart?.tacheIds ?? [])
  const [projets, setProjets] = useState<Projet[]>([])
  const [respire, setRespire] = useState(false)
  const [verrouiller, setVerrouiller] = useState(false)
  const respirationDemarrage = useMagasin((e) => e.reglages.respiration?.auDemarrage !== false)

  useEffect(() => {
    api('projets:liste')
      .then((p) => p && setProjets(p.filter((x: Projet) => !x.archive)))
      .catch(() => {})
  }, [])

  const projet = projets.find((p) => p.id === projetId)

  async function valider(sansObjectif = false) {
    jouer('succes')
    const o: ObjectifSession | null = sansObjectif ? null : { texte: texte.trim(), dureeVisee: duree, categorie: cat, projetId, tacheIds: taches }
    await api(modification ? 'session:objectif' : 'session:demarrer', o)
    if (!sansObjectif && verrouiller && duree) await api('verrou:poser', duree)
    if (projetId) await api('projet:actif', projetId)
    fin()
  }

  function choisirProjet(p: Projet) {
    jouer('pop')
    if (projetId === p.id) {
      setProjetId(undefined)
      setTaches([])
      return
    }
    setProjetId(p.id)
    setTaches([])
    if (!texte) setTexte(`Avancer sur ${p.nom}`)
  }

  return (
    <motion.div className="fixed inset-0 z-[70] flex items-center justify-center overflow-auto py-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.98 }} style={{ backdropFilter: 'blur(24px)', background: 'rgba(238,241,247,.35)' }}>
      <motion.div initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
        <Verre rayon={32} className="p-8 flex flex-col gap-6" style={{ width: 720, maxWidth: '94vw' }}>
          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium" style={{ color: 'var(--texte2)' }}>
              {modification ? 'Changer d’objectif' : 'Nouvelle session'}
            </span>
            <h1 className="m-0 text-[36px] font-bold leading-tight" style={{ letterSpacing: '-0.03em' }}>
              Qu’est-ce que tu crées aujourd’hui ?
            </h1>
          </div>

          <input
            className="champ text-[18px]"
            style={{ padding: '16px 18px', borderRadius: 18 }}
            autoFocus
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && texte.trim() && valider()}
            placeholder="Ex. finir l’éclairage de la scène 3"
            aria-label="Objectif de la session"
          />
          {!texte && dernier?.texte && !modification && (
            <button className="self-start border-0 bg-transparent text-[13px] p-0 -mt-3" style={{ color: 'var(--accent)' }} onClick={() => (setTexte(dernier.texte), setProjetId(dernier.projetId), setCat(dernier.categorie))}>
              Reprendre : « {dernier.texte} »
            </button>
          )}

          {projets.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold" style={{ color: 'var(--texte2)' }}>
                Projet (optionnel)
              </span>
              <div className="flex gap-2 flex-wrap">
                {projets.slice(0, 8).map((p) => (
                  <button key={p.id} className="btn-verre souleve h-10 px-4 text-[13px] flex items-center gap-2" style={projetId === p.id ? { background: p.couleur, color: '#fff', borderColor: p.couleur } : {}} onClick={() => choisirProjet(p)}>
                    <span className="w-2 h-2 rounded-full" style={{ background: projetId === p.id ? '#fff' : p.couleur }} />
                    {p.nom}
                  </button>
                ))}
              </div>
              {projet && projet.sections.some((s) => s.taches.some((t) => !t.fait)) && (
                <div className="flex flex-col gap-1 mt-1 max-h-[180px] overflow-auto pr-2">
                  <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                    Tâches du jour
                  </span>
                  {projet.sections.flatMap((s) =>
                    s.taches
                      .filter((t) => !t.fait)
                      .map((t) => (
                        <label key={t.id} className="flex items-center gap-2 text-[14px] cursor-pointer">
                          <input type="checkbox" checked={taches.includes(t.id)} onChange={(e) => setTaches((x) => (e.target.checked ? [...x, t.id] : x.filter((y) => y !== t.id)))} />
                          <span style={{ color: 'var(--texte2)' }}>{s.nom} ·</span> {t.texte}
                        </label>
                      ))
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold" style={{ color: 'var(--texte2)' }}>
              Durée visée (optionnel)
            </span>
            <div className="flex gap-2 flex-wrap">
              {DUREES.map((d) => (
                <button key={d} className="btn-verre souleve h-10 px-4 text-[13px]" style={duree === d ? { background: 'var(--bouton)', color: 'var(--bouton-texte)' } : {}} onClick={() => (jouer('tick'), setDuree(duree === d ? undefined : d))}>
                  {d < 60 ? `${d} min` : `${d / 60} h`}
                </button>
              ))}
            </div>
          </div>

          {duree && (
            <label className="flex items-start gap-3 rounded-2xl p-3 cursor-pointer -mt-2" style={{ background: verrouiller ? 'rgba(79,124,255,.12)' : 'var(--piste)' }}>
              <input type="checkbox" className="mt-1" checked={verrouiller} onChange={(e) => (jouer('tick'), setVerrouiller(e.target.checked))} />
              <span className="text-[13px] leading-snug">
                <b>Verrouiller WorkOS pendant {duree < 60 ? `${duree} min` : `${duree / 60} h`}</b>
                <br />
                <span style={{ color: 'var(--texte2)' }}>Impossible de quitter avant la fin, même avec le mot de passe (urgence : code de secours).</span>
              </span>
            </label>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold" style={{ color: 'var(--texte2)' }}>
              Catégorie principale (optionnel)
            </span>
            <div className="flex gap-2 flex-wrap">
              {cats.map((c) => (
                <button
                  key={c.id}
                  className="btn-verre souleve h-9 px-3 text-[13px] flex items-center gap-2"
                  style={cat === c.id ? { background: rgba(c.couleur, 0.16), borderColor: rgba(c.couleur, 0.5), color: c.couleur } : {}}
                  onClick={() => (jouer('tick'), setCat(cat === c.id ? undefined : c.id))}
                >
                  <Icone nom={c.icone} taille={14} couleur={c.couleur} />
                  {c.nom}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-4">
              <button className="border-0 bg-transparent text-[14px] p-0" style={{ color: 'var(--texte2)' }} onClick={() => (modification ? fin() : valider(true))}>
                {modification ? 'Annuler' : 'Passer pour cette fois'}
              </button>
              {!modification && respirationDemarrage && (
                <button className="btn-verre souleve h-10 px-4 text-[13px] flex items-center gap-2" onClick={() => setRespire(true)}>
                  <Icone nom="respiration" taille={15} /> Respirer 1 minute d’abord
                </button>
              )}
            </div>
            <button className="btn-noir souleve h-12 px-8 text-[15px]" disabled={!texte.trim()} style={{ opacity: texte.trim() ? 1 : 0.4 }} onClick={() => valider()}>
              {modification ? 'Enregistrer' : 'C’est parti'}
            </button>
          </div>
        </Verre>
      </motion.div>
      <AnimatePresence>{respire && <Respiration fermer={() => setRespire(false)} />}</AnimatePresence>
    </motion.div>
  )
}

export function majEtatDepuisMain(e: any) {
  maj({ etat: e })
}
