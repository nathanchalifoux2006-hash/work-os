// Détail d'un projet : couverture, fichiers à lancer, sections, tâches (glisser-déposer), % de complétion.

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, Reorder } from 'framer-motion'
import { Anneau, Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { Modale } from '../composants/Modale'
import { Confettis } from '../composants/Confettis'
import { api, formatDuree, rgba } from '../lib/api'
import { jouer } from '../lib/sons'
import { toast, useMagasin } from '../lib/store'
import { COULEURS_PROJET, lancerProjet, pourcentage, rechargerProjets } from '../lib/projets'
import type { Projet, Section, Tache } from '../../../shared/types'

export function ProjetDetail({ p, retour }: { p: Projet; retour: () => void }) {
  const scan = useMagasin((e) => e.scan)
  const projetActif = useMagasin((e) => e.etat?.projetActifId)
  const [confettis, setConfettis] = useState(false)
  const [capture, setCapture] = useState(false)
  const [nouvelleSection, setNouvelleSection] = useState('')
  const pct = pourcentage(p)
  const l = scan?.logiciels.find((x) => x.id === p.logiciel)
  const ue = scan?.logiciels.find((x) => x.id === 'unreal')
  const estUnreal = p.fichiers.some((f) => f.toLowerCase().endsWith('.uproject')) || p.logiciel === 'unreal'
  const installes = (scan?.logiciels ?? []).filter((x) => x.installe && !x.aliasDe && x.typeCible !== 'web')

  async function modifier(d: Partial<Projet>) {
    await api('projets:modifier', p.id, d)
    await rechargerProjets()
  }

  async function ajouterFichier(dossier: boolean) {
    const f: string[] = await api('choisir-fichier', { titre: dossier ? 'Dossier du projet' : 'Fichier du projet', dossier, multiple: !dossier })
    if (f?.length) modifier({ fichiers: [...p.fichiers, ...f.filter((x) => !p.fichiers.includes(x))] })
  }

  async function couvertureFichier() {
    const f = await api('choisir-fichier', { titre: 'Image de couverture', filtres: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }] })
    if (!f?.[0]) return
    const img = await api('projets:couverture-fichier', f[0]).catch((e: Error) => (toast(e.message, 'erreur'), null))
    if (img) modifier({ couverture: img })
  }

  async function cocher(t: Tache) {
    jouer(t.fait ? 'tick' : 'coche') // son immédiat : la case se coche avant même la réponse de la base
    const r = await api('taches:cocher', t.id, !t.fait)
    await rechargerProjets()
    if (r?.projetTermine && !t.fait) {
      jouer('succes')
      setConfettis(true)
      toast('Projet terminé à 100 % ! Bravo !', 'succes')
    }
  }

  async function ajouterSection() {
    if (!nouvelleSection.trim()) return
    await api('sections:creer', p.id, nouvelleSection.trim())
    setNouvelleSection('')
    jouer('pop')
    rechargerProjets()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button className="btn-verre souleve h-10 px-4 text-[14px] flex items-center gap-1" onClick={() => (jouer('whoosh'), retour())}>
          <Icone nom="retour" taille={16} /> Projets
        </button>
        {projetActif === p.id && (
          <span className="text-[12px] font-semibold rounded-full px-3 py-1" style={{ background: rgba(p.couleur, 0.14), color: p.couleur }}>
            Projet actif : le temps est compté ici
          </span>
        )}
      </div>

      <Verre rayon={30} className="overflow-hidden">
        <div className="relative h-44 bg-cover bg-center" style={{ backgroundImage: p.couverture ? `url(${p.couverture})` : `linear-gradient(135deg, ${rgba(p.couleur, 0.55)}, ${rgba(p.couleur, 0.15)})` }}>
          <div className="absolute right-3 top-3 flex gap-2">
            <button className="btn-verre souleve h-9 px-3 text-[12px] flex items-center gap-1" onClick={couvertureFichier}>
              <Icone nom="image" taille={14} /> Choisir une image
            </button>
            <button className="btn-verre souleve h-9 px-3 text-[12px] flex items-center gap-1" onClick={() => setCapture(true)}>
              <Icone nom="capture" taille={14} /> Capturer
            </button>
            {p.couverture && (
              <button className="btn-verre souleve h-9 w-9 flex items-center justify-center p-0" aria-label="Retirer la couverture" onClick={() => modifier({ couverture: null })}>
                <Icone nom="fermer" taille={14} />
              </button>
            )}
          </div>
        </div>
        <div className="p-6 flex flex-wrap gap-6 items-start">
          <Anneau valeur={pct / 100} couleur={p.couleur} taille={110} epaisseur={10}>
            <span className="text-[26px] font-bold">{pct} %</span>
            <span className="text-[11px]" style={{ color: 'var(--texte2)' }}>
              {p.tachesFaites}/{p.tachesTotal} tâches
            </span>
          </Anneau>
          <div className="flex-1 min-w-[280px] flex flex-col gap-3">
            <input
              className="bg-transparent border-0 outline-none text-[32px] font-bold p-0"
              style={{ letterSpacing: '-0.03em', color: 'var(--texte)' }}
              defaultValue={p.nom}
              onBlur={(e) => e.target.value.trim() && e.target.value !== p.nom && modifier({ nom: e.target.value.trim() })}
              aria-label="Nom du projet"
            />
            <div className="flex gap-2 flex-wrap items-center">
              {COULEURS_PROJET.map((c) => (
                <button key={c} aria-label={`Couleur ${c}`} onClick={() => modifier({ couleur: c })} className="w-6 h-6 rounded-full border-0 p-0" style={{ background: c, boxShadow: c === p.couleur ? `0 0 0 2px var(--fond), 0 0 0 4px ${c}` : 'none' }} />
              ))}
              <select className="champ py-[6px] text-[13px] ml-2" value={p.logiciel ?? ''} onChange={(e) => modifier({ logiciel: e.target.value || null })} aria-label="Logiciel principal">
                <option value="">Logiciel principal…</option>
                {installes.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nom}
                  </option>
                ))}
              </select>
              {estUnreal && ue?.versions && ue.versions.length > 0 && (
                <select className="champ py-[6px] text-[13px]" value={p.versionUnreal ?? ''} onChange={(e) => modifier({ versionUnreal: e.target.value || null })} aria-label="Version d’Unreal">
                  <option value="">Unreal : version la plus récente</option>
                  {ue.versions.map((v) => (
                    <option key={v.exe} value={v.version}>
                      Unreal Engine {v.version}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>
              {formatDuree(p.secondes)} passées sur ce projet{l ? ` · ${l.nom}` : ''}
            </div>
          </div>
          <div className="flex flex-col gap-2 min-w-[260px]">
            <button className="btn-noir souleve h-12 px-6 text-[15px] flex items-center gap-2 justify-center" onClick={() => lancerProjet(p)}>
              <Icone nom="lecture" taille={16} couleur="currentColor" /> Lancer
            </button>
            {p.fichiers.map((f) => (
              <div key={f} className="flex items-center gap-2 rounded-xl px-3 py-2 text-[12px]" style={{ background: 'var(--piste)' }}>
                <Icone nom={/\.[a-z0-9]+$/i.test(f) ? 'fichier' : 'dossier'} taille={14} couleur="var(--texte2)" />
                <span className="truncate flex-1" title={f}>
                  {f.split('\\').pop()}
                </span>
                <button className="border-0 bg-transparent p-0" title="Lancer ce fichier" aria-label="Lancer ce fichier" onClick={() => lancerProjet(p, f)}>
                  <Icone nom="lecture" taille={13} />
                </button>
                <button className="border-0 bg-transparent p-0" title="Retirer" aria-label="Retirer ce fichier" onClick={() => modifier({ fichiers: p.fichiers.filter((x) => x !== f) })}>
                  <Icone nom="fermer" taille={13} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <button className="btn-verre souleve h-9 px-3 text-[12px] flex-1" onClick={() => ajouterFichier(false)}>
                + Fichier
              </button>
              <button className="btn-verre souleve h-9 px-3 text-[12px] flex-1" onClick={() => ajouterFichier(true)}>
                + Dossier
              </button>
            </div>
          </div>
        </div>
      </Verre>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        {p.sections.map((s) => (
          <BlocSection key={s.id} s={s} couleur={p.couleur} cocher={cocher} />
        ))}
        <Verre rayon={26} className="p-5 flex flex-col gap-3 justify-center" style={{ borderStyle: 'dashed' }}>
          <input className="champ" value={nouvelleSection} onChange={(e) => setNouvelleSection(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ajouterSection()} placeholder="Nouvelle section (ex. Animation)" aria-label="Nouvelle section" />
          <button className="btn-verre souleve h-10 text-[13px]" onClick={ajouterSection}>
            Ajouter la section
          </button>
        </Verre>
      </div>

      <div className="flex gap-2 justify-end">
        <button
          className="btn-verre souleve h-10 px-5 text-[13px] flex items-center gap-2"
          onClick={async () => {
            await modifier({ archive: !p.archive })
            toast(p.archive ? 'Projet ressorti de l’archive' : 'Projet archivé', 'succes')
            retour()
          }}
        >
          <Icone nom="archive" taille={15} /> {p.archive ? 'Désarchiver' : 'Archiver'}
        </button>
        <SupprimerProjet p={p} apres={retour} />
      </div>

      {confettis && <Confettis fin={() => setConfettis(false)} />}
      <AnimatePresence>{capture && <CaptureCouverture fermer={() => setCapture(false)} choisir={(img) => modifier({ couverture: img })} />}</AnimatePresence>
    </div>
  )
}

function BlocSection({ s, couleur, cocher }: { s: Section; couleur: string; cocher: (t: Tache) => void }) {
  const [ordre, setOrdre] = useState(s.taches)
  const [texte, setTexte] = useState('')
  const [echeance, setEcheance] = useState('')
  const enCours = useRef(false)
  useEffect(() => {
    if (!enCours.current) setOrdre(s.taches)
  }, [s.taches])
  const faites = s.taches.filter((t) => t.fait).length
  const pct = s.taches.length ? faites / s.taches.length : 0

  async function ajouter() {
    if (!texte.trim()) return
    await api('taches:creer', s.id, texte.trim(), echeance || null)
    setTexte('')
    setEcheance('')
    jouer('pop')
    rechargerProjets()
  }

  return (
    <Verre rayon={26} className="p-5 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Anneau valeur={pct} couleur={couleur} taille={34} epaisseur={4} />
        <input
          className="bg-transparent border-0 outline-none text-[16px] font-bold p-0 flex-1 min-w-0"
          style={{ color: 'var(--texte)' }}
          defaultValue={s.nom}
          onBlur={(e) => e.target.value.trim() && e.target.value !== s.nom && api('sections:renommer', s.id, e.target.value.trim()).then(rechargerProjets)}
          aria-label="Nom de la section"
        />
        <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          {faites}/{s.taches.length}
        </span>
        <button
          className="border-0 bg-transparent p-1"
          aria-label="Supprimer la section"
          title="Supprimer la section"
          onClick={async () => {
            if (s.taches.length && !confirm(`Supprimer « ${s.nom} » et ses ${s.taches.length} tâches ?`)) return
            await api('sections:supprimer', s.id)
            rechargerProjets()
          }}
        >
          <Icone nom="poubelle" taille={14} couleur="var(--texte2)" />
        </button>
      </div>
      <Reorder.Group
        axis="y"
        values={ordre}
        onReorder={(o) => {
          enCours.current = true
          setOrdre(o)
        }}
        className="flex flex-col gap-1 list-none p-0 m-0"
      >
        {ordre.map((t) => (
          <Reorder.Item
            key={t.id}
            value={t}
            onDragEnd={async () => {
              await api('taches:ordre', s.id, ordre.map((x) => x.id))
              enCours.current = false
              rechargerProjets()
            }}
            className="flex items-center gap-2 rounded-xl px-2 py-[6px] group"
            style={{ background: 'transparent', cursor: 'grab' }}
            whileDrag={{ scale: 1.03, boxShadow: '0 10px 30px -10px rgba(30,45,90,.35)', background: 'var(--verre-haut)' }}
          >
            <Icone nom="glisser" taille={14} couleur="var(--texte2)" className="opacity-0 group-hover:opacity-60 flex-none" />
            <motion.button
              className="w-6 h-6 rounded-full flex items-center justify-center p-0 flex-none"
              style={{ border: `2px solid ${t.fait ? couleur : 'rgba(91,100,120,.35)'}`, background: t.fait ? couleur : 'transparent' }}
              whileTap={{ scale: 0.75 }}
              animate={t.fait ? { scale: [1, 1.25, 1] } : { scale: 1 }}
              transition={{ duration: 0.35 }}
              onClick={() => {
                setOrdre((o) => o.map((x) => (x.id === t.id ? { ...x, fait: !x.fait } : x)))
                cocher(t)
              }}
              aria-label={t.fait ? 'Décocher' : 'Cocher'}
            >
              {t.fait && (
                <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
                  <motion.path d="M5 12l5 5L20 7" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease: [0.3, 0.8, 0.4, 1], delay: 0.05 }} />
                </svg>
              )}
            </motion.button>
            <span className="flex-1 text-[14px] min-w-0" style={{ color: t.fait ? 'var(--texte2)' : 'var(--texte)', transition: 'color .3s' }}>
              {/* trait qui glisse sur le texte au lieu d'un barré qui apparaît d'un coup */}
              <span className="relative">
                {t.texte}
                <motion.span aria-hidden="true" className="absolute left-0 right-0 top-1/2 h-[1.5px] rounded-full" style={{ background: 'currentColor', originX: 0 }} initial={false} animate={{ scaleX: t.fait ? 1 : 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} />
              </span>
            </span>
            {t.echeance && (
              <span className="text-[11px] rounded-full px-2 py-[2px] whitespace-nowrap" style={{ background: new Date(t.echeance) < new Date() && !t.fait ? 'rgba(232,54,79,.12)' : 'var(--piste)', color: new Date(t.echeance) < new Date() && !t.fait ? '#C2334D' : 'var(--texte2)' }}>
                {new Date(t.echeance + 'T12:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })}
              </span>
            )}
            <button className="border-0 bg-transparent p-0 opacity-0 group-hover:opacity-100" aria-label="Supprimer la tâche" onClick={() => api('taches:supprimer', t.id).then(rechargerProjets)}>
              <Icone nom="fermer" taille={13} couleur="var(--texte2)" />
            </button>
          </Reorder.Item>
        ))}
      </Reorder.Group>
      <div className="flex gap-2">
        <input className="champ flex-1 min-w-0 text-[13px] py-2" value={texte} onChange={(e) => setTexte(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ajouter()} placeholder="Ajouter une tâche…" aria-label="Nouvelle tâche" />
        {/* Champ date vide : « Échéance » au lieu du « aaaa-mm-jj » tronqué de Windows */}
        <span className="relative flex-none">
          <input className={"champ text-[12px] py-2 w-[130px]" + (echeance ? "" : " date-vide")} type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} aria-label="Échéance (optionnelle)" title="Échéance (optionnelle)" />
          {!echeance && (
            <span className="absolute left-[14px] top-1/2 -translate-y-1/2 text-[12px] pointer-events-none" style={{ color: "var(--texte2)" }}>
              Échéance
            </span>
          )}
        </span>
      </div>
    </Verre>
  )
}

function SupprimerProjet({ p, apres }: { p: Projet; apres: () => void }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <>
      <button className="btn-verre souleve h-10 px-5 text-[13px] flex items-center gap-2" style={{ color: '#C2334D' }} onClick={() => setOuvert(true)}>
        <Icone nom="poubelle" taille={15} /> Supprimer
      </button>
      <AnimatePresence>
        {ouvert && (
          <Modale titre="Supprimer ce projet ?" fermer={() => setOuvert(false)} largeur={400}>
            <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
              « {p.nom} », ses sections et ses tâches seront effacés de WorkOS. Tes fichiers sur le disque ne sont pas touchés. Tu préfères peut-être l’archiver ?
            </p>
            <div className="flex gap-2 justify-end">
              <button className="btn-verre souleve h-10 px-5 text-[13px]" onClick={() => setOuvert(false)}>
                Annuler
              </button>
              <button
                className="btn-noir souleve h-10 px-5 text-[13px]"
                style={{ background: '#C2334D' }}
                onClick={async () => {
                  await api('projets:supprimer', p.id)
                  await rechargerProjets()
                  setOuvert(false)
                  apres()
                }}
              >
                Supprimer
              </button>
            </div>
          </Modale>
        )}
      </AnimatePresence>
    </>
  )
}

function CaptureCouverture({ fermer, choisir }: { fermer: () => void; choisir: (img: string) => void }) {
  const [sources, setSources] = useState<{ id: string; nom: string; image: string }[] | null>(null)
  useEffect(() => {
    api('projets:fenetres-capturables').then(setSources).catch(() => setSources([]))
  }, [])
  return (
    <Modale titre="Capturer une fenêtre" fermer={fermer} largeur={720}>
      <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
        Choisis la fenêtre (ex. ta scène dans Unreal ou Blender) qui servira d’image de couverture.
      </p>
      {!sources ? (
        <span style={{ color: 'var(--texte2)' }}>Recherche des fenêtres…</span>
      ) : (
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
          {sources.map((s) => (
            <button
              key={s.id}
              className="btn-verre souleve p-2 flex flex-col gap-2 text-left"
              style={{ borderRadius: 18 }}
              onClick={async () => {
                const img = await api('projets:capturer', s.id).catch(() => null)
                if (img) {
                  jouer('pop')
                  choisir(img)
                  fermer()
                }
              }}
            >
              <img src={s.image} alt="" className="w-full rounded-xl" />
              <span className="text-[12px] truncate font-medium">{s.nom}</span>
            </button>
          ))}
        </div>
      )}
    </Modale>
  )
}
