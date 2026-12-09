// Quitter WorkOS : mot de passe, puis compte à rebours anti-impulsion avec l'objectif du jour.

import { useEffect, useState } from 'react'
import { Modale } from './Modale'
import { Anneau } from './Verre'
import { Fermeture } from './Fermeture'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { useMagasin, toast } from '../lib/store'

export function Quitter({ jeton, fermer }: { jeton: string; fermer: () => void }) {
  const duree: number = useMagasin((e) => e.reglages.antiImpulsionSecondes ?? 30)
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const suivi = useMagasin((e) => e.reglages.suiviArrierePlan !== false)
  const [reste, setReste] = useState(duree)

  useEffect(() => {
    const t = setInterval(() => setReste((r: number) => Math.max(0, r - 1)), 1000)
    return () => clearInterval(t)
  }, [])

  const [fermeture, setFermeture] = useState(false)

  async function quitterVraiment() {
    try {
      await api('quitter', jeton)
      // WorkOS passe en arrière-plan (il continue de compter ton temps) : la fenêtre se referme, prête pour le retour
      setTimeout(fermer, 400)
    } catch {
      setFermeture(false)
      toast('Le mot de passe a expiré, recommence.', 'erreur')
      fermer()
    }
  }

  function confirmer() {
    setFermeture(true) // l'animation de fermeture se joue, puis l'app se ferme
  }

  if (fermeture) return <Fermeture fin={quitterVraiment} />

  return (
    <Modale titre="Tu veux vraiment quitter ?" fermer={fermer} largeur={460}>
      <div className="flex items-center gap-5">
        <Anneau valeur={reste / duree} couleur="#2F6BFF" taille={86} epaisseur={7}>
          <span className="text-[24px] font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {reste}
          </span>
        </Anneau>
        <div className="flex flex-col gap-1">
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Ton objectif du jour
          </span>
          <span className="text-[17px] font-semibold">{objectif || 'Créer quelque chose dont tu es fier'}</span>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Prends ces quelques secondes pour vérifier que c’est bien ce que tu veux.
          </span>
          {suivi && (
            <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
              WorkOS continuera de compter ton temps en arrière-plan (icône près de l’horloge).
            </span>
          )}
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <button
          className="btn-noir souleve h-11 px-6 text-[14px]"
          onClick={() => {
            jouer('pop')
            fermer()
          }}
        >
          Je reste
        </button>
        <button className="btn-verre souleve h-11 px-6 text-[14px]" disabled={reste > 0} style={{ opacity: reste > 0 ? 0.45 : 1 }} onClick={confirmer}>
          {reste > 0 ? `Quitter (${reste} s)` : 'Quitter WorkOS'}
        </button>
      </div>
    </Modale>
  )
}
