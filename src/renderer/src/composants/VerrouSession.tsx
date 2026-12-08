// Verrou de session (inspiré de Cold Turkey) : tu as choisi de ne pas pouvoir quitter avant une heure précise.
// Sortie d'urgence : le code de secours écrit sur papier.

import { useEffect, useState } from 'react'
import { Modale } from './Modale'
import { Icone } from './Icone'
import { api, formatMinuteur } from '../lib/api'
import { jouer } from '../lib/sons'
import { toast } from '../lib/store'

export function VerrouSession({ jusqua, fermer }: { jusqua: number; fermer: () => void }) {
  const [, tic] = useState(0)
  const [urgence, setUrgence] = useState(false)
  const [code, setCode] = useState('')
  useEffect(() => {
    const t = setInterval(() => tic((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const reste = Math.max(0, Math.round((jusqua - Date.now()) / 1000))
  useEffect(() => {
    if (reste === 0) fermer()
  }, [reste])

  return (
    <Modale titre="Session verrouillée" fermer={fermer} largeur={440}>
      <div className="flex items-center gap-4">
        <span className="w-14 h-14 rounded-2xl flex items-center justify-center flex-none" style={{ background: 'rgba(79,124,255,.14)' }}>
          <Icone nom="cadenas" taille={26} couleur="var(--accent)" />
        </span>
        <div>
          <div className="text-[15px]">Tu as choisi de rester dans WorkOS jusqu’à {new Date(jusqua).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}.</div>
          <div className="text-[28px] font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {reste >= 3600 ? `${Math.floor(reste / 3600)} h ` : ''}
            {formatMinuteur(reste % 3600)}
          </div>
        </div>
      </div>
      <button className="btn-noir souleve h-11 text-[14px]" onClick={() => (jouer('pop'), fermer())}>
        Je reste concentré
      </button>
      {!urgence ? (
        <button className="border-0 bg-transparent text-[12px] p-0" style={{ color: 'var(--texte2)' }} onClick={() => setUrgence(true)}>
          Urgence : lever le verrou avec le code de secours
        </button>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await api('verrou:lever', code)
              toast('Verrou levé', 'info')
              fermer()
            } catch (x) {
              jouer('erreur')
              toast((x as Error).message, 'erreur')
            }
          }}
        >
          <input className="champ flex-1 text-[13px] py-2" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Code de secours" autoFocus />
          <button className="btn-verre h-10 px-4 text-[13px]">Lever</button>
        </form>
      )}
    </Modale>
  )
}
