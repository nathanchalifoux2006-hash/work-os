// Navigateurs ordinaires ouverts hors de WorkOS : ton Chrome habituel (lien cliqué dans Discord ou VS Code,
// raccourci du bureau), Firefox, Opera, Vivaldi, Arc, Tor, Yandex… Ils échapperaient aux restrictions.
// Dès qu'une de leurs fenêtres passe au premier plan, WorkOS lit son adresse, la ferme poliment et rouvre la page
// dans le même navigateur, supervisé (profil « WorkOS ») ; Firefox & cie : dans ton navigateur choisi (ou l'app Internet).
// - Le navigateur supervisé est reconnu à sa ligne de commande (lancé avec un profil « WorkOS ») : jamais fermé.
// - Seulement quand WorkOS est ouvert (pas en arrière-plan), dans la version installée, hors mode verrouillé
//   (qui ferme lui-même les navigateurs). Réglage « rapatrierNavigateurs » (Réglages → Navigateur), activé par défaut.
// Coût : la fenêtre au premier plan est déjà connue chaque seconde ; une seule lecture par processus de navigateur.

import { app, Notification } from 'electron'
import { modules } from './modules'
import { reglages } from './reglages'
import { fenetreCourante } from './surveillance'
import { fermerFenetre, ligneDeCommande, urlNavigateur, InfoFenetre } from './helper'
import { ouvrirInternet } from './internet'
import { dossierProfilsNavigateur, navigateurSupervisablePour } from './navigateurExterne'
import { kiosqueActif } from './kiosque'
import { evenement } from './db'
import { jourLocal } from './logique/score'
import { adresseDeBarre, estProfilWorkOS, nomNavigateur } from './logique/navigateurs'

type Verdict = { v: 'workos' | 'ordinaire' | 'inconnu'; t: number }
const verdicts = new Map<number, Verdict>() // pid → navigateur supervisé ou non
const rapatries = new Map<number, number>() // pid → dernier rapatriement
let permis = false
let enArriere = false
let occupe = false
let dernierAvis = 0

const attendre = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

async function verdict(pid: number): Promise<Verdict['v']> {
  const d = verdicts.get(pid)
  // « inconnu » (lecture impossible) : on réessaie dans 30 s
  if (d && (d.v !== 'inconnu' || Date.now() - d.t < 30_000)) return d.v
  const cmd = await ligneDeCommande(pid)
  // test : seulement le navigateur de test (marqueur dans sa ligne de commande), jamais ton vrai navigateur
  const test = process.env.WORKOS_TEST_NAVIGATEURS
  const v: Verdict['v'] = !cmd ? 'inconnu' : estProfilWorkOS(cmd, dossierProfilsNavigateur()) ? 'workos' : test && !cmd.includes(test) ? 'inconnu' : 'ordinaire'
  verdicts.set(pid, { v, t: Date.now() })
  if (verdicts.size > 60) verdicts.delete(verdicts.keys().next().value!)
  return v
}

async function rapatrier(f: InfoFenetre, nom: string) {
  // fenêtre de plus du même navigateur juste après (dialogue « fermer les onglets ? »…) : on la ferme seulement
  if (Date.now() - (rapatries.get(f.pid) ?? 0) < 8000) return void (await fermerFenetre(f.hwnd))
  // la page vient peut-être de s'ouvrir (lien cliqué ailleurs) : on laisse un instant à la barre d'adresse
  let url = adresseDeBarre(await urlNavigateur(f.hwnd))
  if (!url) {
    await attendre(900)
    url = adresseDeBarre(await urlNavigateur(f.hwnd))
  }
  // toujours au premier plan ? (tu as peut-être changé de fenêtre entre-temps : on ne ferme rien dans ton dos)
  if (fenetreCourante()?.hwnd !== f.hwnd) return
  rapatries.set(f.pid, Date.now())
  await fermerFenetre(f.hwnd)
  // Edge rouvert dans Edge supervisé, Opera dans Opera… ; Firefox & cie : dans ton navigateur choisi
  await ouvrirInternet(url ?? undefined, navigateurSupervisablePour(f.chemin)?.id)
  evenement(jourLocal(), 'navigateur-rapatrie', { navigateur: nom, url })
  if (Date.now() - dernierAvis > 10 * 60_000) {
    dernierAvis = Date.now()
    new Notification({
      title: `${nom} rouvert dans WorkOS`,
      body: 'Ta page s’ouvre dans le navigateur de WorkOS, avec tes sites autorisés. Pour garder les autres navigateurs : Réglages → Navigateur.',
      silent: true
    }).show()
  }
}

async function verifier() {
  const f = fenetreCourante()
  const nom = nomNavigateur(f?.exe, f?.chemin)
  if (!f || !nom || !f.pid || f.pid === process.pid) return
  if ((await verdict(f.pid)) !== 'ordinaire') return
  await rapatrier(f, nom)
}

modules.push({
  nom: 'autresNavigateurs',
  demarrer({ kiosque }) {
    // jamais pendant les captures ni en développement (sauf test explicite) : on ne ferme pas ton navigateur
    permis = !kiosque && ((app.isPackaged && !process.env.WORKOS_CAPTURE) || !!process.env.WORKOS_TEST_NAVIGATEURS)
  },
  seconde() {
    if (!permis || enArriere || occupe || kiosqueActif() || reglages().rapatrierNavigateurs === false) return
    occupe = true
    verifier()
      .catch((e) => console.error('[autresNavigateurs]', e))
      .finally(() => (occupe = false))
  },
  arrierePlan(actif) {
    enArriere = actif
  }
})
