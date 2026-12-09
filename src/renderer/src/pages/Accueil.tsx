import { Entete } from '../accueil/Entete'
import { useOuverts } from '../accueil/Ouverts'
import { GrilleWidgets } from '../accueil/Widgets'

export function Accueil() {
  useOuverts()
  return (
    <div className="flex flex-col gap-7">
      <Entete />
      {/* Accueil en widgets : « Personnaliser » pour ajouter, retirer, déplacer, agrandir */}
      <GrilleWidgets />
    </div>
  )
}
