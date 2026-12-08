// « Projets en cours » sur l'accueil : cartes avec icône du logiciel, tâches, barre de progression et « Lancer ».

import { Verre } from '../composants/Verre'
import { IconeLogiciel } from '../composants/Tuile'
import { initiales, rgba } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin } from '../lib/store'
import { lancerProjet, pourcentage, useProjets } from '../lib/projets'
import type { Projet } from '../../../shared/types'

export function CarteProjet({ p, ouvrir }: { p: Projet; ouvrir?: () => void }) {
  const scan = useMagasin((e) => e.scan)
  const l = scan?.logiciels.find((x) => x.id === p.logiciel)
  const pct = pourcentage(p)
  return (
    <Verre as="article" rayon={26} className="p-4 flex flex-col gap-[14px] cursor-pointer" onClick={ouvrir} onMouseEnter={() => jouer('tick')}>
      {p.couverture && <div className="h-24 -mx-4 -mt-4 mb-0 rounded-t-[26px] bg-cover bg-center" style={{ backgroundImage: `url(${p.couverture})` }} />}
      <div className="flex items-center gap-3">
        {l ? (
          <IconeLogiciel l={l} couleur={p.couleur} taille={46} />
        ) : (
          <div className="w-[46px] h-[46px] flex-none rounded-[15px] flex items-center justify-center font-bold text-[14px] text-white" style={{ background: `linear-gradient(150deg, ${rgba(p.couleur, 0.7)}, ${p.couleur})` }}>
            {initiales(p.nom)}
          </div>
        )}
        <div className="min-w-0">
          <div className="font-semibold text-[15px] truncate">{p.nom}</div>
          <div className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            {l?.nom ?? 'Projet'} · {p.tachesFaites} tâche{p.tachesFaites > 1 ? 's' : ''} sur {p.tachesTotal}
          </div>
        </div>
      </div>
      <div className="h-[6px] rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${rgba(p.couleur, 0.6)}, ${p.couleur})`, transition: 'width .8s cubic-bezier(.3,1.2,.45,1)' }} />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          {pct} % terminé
        </span>
        <button
          className="btn-noir souleve h-10 px-[18px] text-[13px]"
          onMouseEnter={() => jouer('tick')}
          onClick={(e) => {
            e.stopPropagation()
            lancerProjet(p)
          }}
        >
          Lancer
        </button>
      </div>
    </Verre>
  )
}

export function ProjetsEnCours() {
  const projets = useProjets().filter((p) => !p.archive)
  if (projets.length === 0)
    return (
      <section className="flex flex-col gap-[14px]">
        <h2 className="m-0 text-[20px] font-bold tracking-tight">Projets en cours</h2>
        <Verre rayon={26} className="p-5 flex items-center justify-between gap-4">
          <span className="text-[14px]" style={{ color: 'var(--texte2)' }}>
            Crée ton premier projet pour le lancer d’un clic et suivre tes tâches.
          </span>
          <button className="btn-noir souleve h-10 px-5 text-[13px]" onClick={() => maj({ onglet: 'projets' })}>
            Créer un projet
          </button>
        </Verre>
      </section>
    )
  return (
    <section className="flex flex-col gap-[14px]">
      <div className="flex justify-between items-baseline">
        <h2 className="m-0 text-[20px] font-bold tracking-tight">Projets en cours</h2>
        <button className="border-0 bg-transparent text-[14px] font-medium p-0" style={{ color: 'var(--accent)' }} onClick={() => maj({ onglet: 'projets' })}>
          Tout voir
        </button>
      </div>
      <div className="grid gap-[14px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
        {projets.slice(0, 3).map((p) => (
          <CarteProjet key={p.id} p={p} ouvrir={() => maj({ onglet: 'projets', projetOuvert: p.id })} />
        ))}
      </div>
    </section>
  )
}
