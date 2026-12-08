import { Entete } from '../accueil/Entete'
import { useOuverts } from '../accueil/Ouverts'
import { GrilleWidgets } from '../accueil/Widgets'

export function Accueil({ changerObjectif }: { changerObjectif: () => void }) {
  useOuverts()
  return (
    <div className="flex flex-col gap-7">
      <Entete changerObjectif={changerObjectif} />
      {/* Accueil en widgets : « Personnaliser » pour ajouter, retirer, déplacer, agrandir */}
      <GrilleWidgets />
    </div>
  )
}
