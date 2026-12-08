import { Entete } from '../accueil/Entete'
import { Categories } from '../accueil/Categories'
import { OuvertsEtFavoris, useOuverts } from '../accueil/Ouverts'
import { Pomodoro } from '../accueil/Pomodoro'
import { ProjetsEnCours } from '../accueil/ProjetsEnCours'
import { MusiqueAmbiance } from '../accueil/MusiqueAmbiance'
import { DefiDuJour } from '../accueil/Defi'

export function Accueil({ changerObjectif }: { changerObjectif: () => void }) {
  useOuverts()
  return (
    <div className="flex flex-col gap-7">
      <Entete changerObjectif={changerObjectif} />
      <div className="flex flex-wrap gap-6 items-start">
        <main className="flex flex-col gap-7 min-w-0" style={{ flex: '999 1 640px' }}>
          <OuvertsEtFavoris />
          <ProjetsEnCours />
          <Categories />
        </main>
        <aside className="flex flex-col gap-4 max-w-full" style={{ flex: '0 0 320px' }}>
          <Pomodoro />
          <MusiqueAmbiance />
          <DefiDuJour />
        </aside>
      </div>
    </div>
  )
}
