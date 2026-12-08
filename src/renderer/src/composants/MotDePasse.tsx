// Fenêtres du mot de passe : demande, création au premier lancement, code de secours.

import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Modale } from './Modale'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin, toast } from '../lib/store'

function useDecompte(jusqua: number) {
  const [, f] = useState(0)
  useEffect(() => {
    if (jusqua <= Date.now()) return
    const t = setInterval(() => f((x) => x + 1), 500)
    return () => clearInterval(t)
  }, [jusqua])
  return Math.max(0, Math.ceil((jusqua - Date.now()) / 1000))
}

/** Demande du mot de passe (pour les actions protégées). */
export function DemandeMotDePasse() {
  const demande = useMagasin((e) => e.demandeMdp)
  return <AnimatePresence>{demande && <FormulaireMdp key="mdp" raison={demande.raison} resoudre={demande.resoudre} />}</AnimatePresence>
}

function FormulaireMdp({ raison, resoudre }: { raison: string; resoudre: (j: string | null) => void }) {
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState('')
  const [bloque, setBloque] = useState(0)
  const [secoue, setSecoue] = useState(false)
  const [secours, setSecours] = useState(false)
  const reste = useDecompte(bloque)

  useEffect(() => {
    api('mdp:infos').then((i) => i && setBloque(i.bloqueJusqua))
  }, [])

  async function valider(e: React.FormEvent) {
    e.preventDefault()
    if (reste > 0) return
    const r = await api('mdp:verifier', mdp)
    if (r?.ok) {
      jouer('pop')
      resoudre(r.jeton)
      return
    }
    jouer('erreur')
    setSecoue(true)
    setTimeout(() => setSecoue(false), 450)
    setMdp('')
    setBloque(r?.bloqueJusqua ?? 0)
    setErreur(r?.bloqueJusqua > Date.now() ? 'Trop d’erreurs. Respire un coup, puis réessaie.' : `Mot de passe incorrect (${r?.tentatives ?? 1} essai${(r?.tentatives ?? 1) > 1 ? 's' : ''}).`)
  }

  if (secours) return <ReinitialiserMdp fermer={() => setSecours(false)} />

  return (
    <Modale titre="Mot de passe" fermer={() => resoudre(null)} largeur={400}>
      <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
        {raison}
      </p>
      <form onSubmit={valider} className={`flex flex-col gap-3 ${secoue ? 'secoue' : ''}`}>
        <input className="champ" type="password" autoFocus value={mdp} onChange={(e) => setMdp(e.target.value)} placeholder="Ton mot de passe" disabled={reste > 0} aria-label="Mot de passe" />
        {erreur && <div className="text-[13px]" style={{ color: '#C2334D' }}>{erreur}</div>}
        {reste > 0 && <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>Nouvel essai possible dans {reste} s</div>}
        <div className="flex gap-2 justify-between items-center">
          <button type="button" className="border-0 bg-transparent text-[13px] p-0" style={{ color: 'var(--accent)' }} onClick={() => setSecours(true)}>
            Mot de passe oublié ?
          </button>
          <button className="btn-noir souleve h-11 px-6 text-[14px]" disabled={reste > 0}>
            Valider
          </button>
        </div>
      </form>
    </Modale>
  )
}

/** Premier lancement : choix du mot de passe, puis affichage du code de secours (une seule fois). */
export function CreationMotDePasse({ fin, peutReporter }: { fin: () => void; peutReporter: boolean }) {
  const [mdp, setMdp] = useState('')
  const [mdp2, setMdp2] = useState('')
  const [erreur, setErreur] = useState('')
  const [code, setCode] = useState<string | null>(null)
  const [note, setNote] = useState(false)

  async function valider(e: React.FormEvent) {
    e.preventDefault()
    if (mdp.length < 6) return setErreur('Au moins 6 caractères.')
    if (mdp !== mdp2) return setErreur('Les deux mots de passe ne sont pas identiques.')
    const r = await api('mdp:definir', mdp)
    if (!r?.ok) return setErreur(r?.erreur ?? 'Erreur')
    jouer('succes')
    setCode(r.codeSecours)
    maj({ mdp: { defini: true, bloqueJusqua: 0, tentatives: 0 } })
  }

  if (code)
    return (
      <Modale titre="Ton code de secours" largeur={460} sansFermer>
        <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
          Note ce code <b>sur papier</b> et range-le. Il te permet de changer ton mot de passe si tu l’oublies. Il ne sera plus jamais affiché.
        </p>
        <div className="text-center text-[28px] font-bold tracking-[0.12em] py-4 rounded-2xl select-text" style={{ background: 'var(--piste)', fontVariantNumeric: 'tabular-nums' }}>
          {code}
        </div>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" checked={note} onChange={(e) => setNote(e.target.checked)} /> Je l’ai noté sur papier
        </label>
        <button className="btn-noir souleve h-11 text-[14px]" disabled={!note} style={{ opacity: note ? 1 : 0.4 }} onClick={fin}>
          Continuer
        </button>
      </Modale>
    )

  return (
    <Modale titre="Choisis ton mot de passe" largeur={440} sansFermer>
      <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
        Il sera demandé pour quitter WorkOS, ouvrir les réglages et modifier les logiciels ou les sites autorisés. Choisis-en un que tu n’utilises nulle part ailleurs.
      </p>
      <form onSubmit={valider} className="flex flex-col gap-3">
        <input className="champ" type="password" autoFocus value={mdp} onChange={(e) => setMdp(e.target.value)} placeholder="Mot de passe (6 caractères minimum)" aria-label="Mot de passe" />
        <input className="champ" type="password" value={mdp2} onChange={(e) => setMdp2(e.target.value)} placeholder="Confirme le mot de passe" aria-label="Confirmation" />
        {erreur && <div className="text-[13px]" style={{ color: '#C2334D' }}>{erreur}</div>}
        <div className="flex justify-between items-center gap-2">
          {peutReporter ? (
            <button type="button" className="border-0 bg-transparent text-[13px] p-0" style={{ color: 'var(--texte2)' }} onClick={fin}>
              Plus tard (mode développement)
            </button>
          ) : (
            <span />
          )}
          <button className="btn-noir souleve h-11 px-6 text-[14px]">Créer</button>
        </div>
      </form>
    </Modale>
  )
}

function ReinitialiserMdp({ fermer }: { fermer: () => void }) {
  const [code, setCode] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState('')
  const [nouveauCode, setNouveauCode] = useState<string | null>(null)

  async function valider(e: React.FormEvent) {
    e.preventDefault()
    const r = await api('mdp:reinitialiser', code, mdp)
    if (!r?.ok) {
      jouer('erreur')
      return setErreur(r?.erreur ?? 'Erreur')
    }
    jouer('succes')
    setNouveauCode(r.codeSecours)
  }

  if (nouveauCode)
    return (
      <Modale titre="Mot de passe changé" largeur={440} sansFermer>
        <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
          Ton ancien code de secours ne marche plus. Voici le nouveau : note-le sur papier.
        </p>
        <div className="text-center text-[26px] font-bold tracking-[0.12em] py-4 rounded-2xl select-text" style={{ background: 'var(--piste)' }}>
          {nouveauCode}
        </div>
        <button
          className="btn-noir souleve h-11 text-[14px]"
          onClick={() => {
            toast('Nouveau mot de passe enregistré', 'succes')
            fermer()
          }}
        >
          C’est noté
        </button>
      </Modale>
    )

  return (
    <Modale titre="Code de secours" fermer={fermer} largeur={420}>
      <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
        Tape le code de secours noté sur papier au premier lancement, puis choisis un nouveau mot de passe.
      </p>
      <form onSubmit={valider} className="flex flex-col gap-3">
        <input className="champ" autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Code de secours" />
        <input className="champ" type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe" />
        {erreur && <div className="text-[13px]" style={{ color: '#C2334D' }}>{erreur}</div>}
        <button className="btn-noir souleve h-11 text-[14px]">Changer le mot de passe</button>
      </form>
    </Modale>
  )
}
