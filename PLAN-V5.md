# WorkOS 5 — Plan de la refonte

> Document de planification, aucune ligne de code n'est encore écrite. À valider avant de commencer.
> Sources : Apple Human Interface Guidelines (pages macOS, visionOS, Materials, Sidebars, Toolbars, Windows, Typography,
> App icons, Menu bar, Widgets, Ornaments, Spatial layout, Eyes), Dribbble (tags apple-ui, macos app, visionos ui),
> retours d'utilisateurs de remplaçants du shell Windows.

---

## 1. La grande question : qu'est-ce que WorkOS ?

### Ce qu'on a appris
- **Remplacer complètement Windows est fragile.** Les remplaçants du shell (Cairo, StartAllBack, Open-Shell) cassent
  aux mises à jour de Windows ; Microsoft a même bloqué certains outils de personnalisation dans Windows 11 24H2 ; les
  remplacements complets peuvent causer des démarrages en boucle. Chez nous, les parties les plus fragiles sont déjà
  celles-là : barre des tâches cachée, touche Windows interceptée, place réservée (AppBar), fond d'écran remplacé.
- **Les apps de concentration qui marchent** tournent autour d'une **session** : un objectif, un temps, des distractions
  bloquées, un bilan. Les plaintes : minuteur qui s'arrête quand l'app est réduite, plantages, trop de complexité.
- **Apple** : un Mac est fait pour « des heures de concentration profonde » avec plusieurs apps ouvertes, le plein écran
  sert à « un contexte sans distraction », et on laisse les gens **personnaliser** barres d'outils et fenêtres.

### Recommandation : un modèle hybride, « le Mac pour créer, sur ton PC »
| Mode | Quand | Ce que fait WorkOS | Ce qu'il ne touche pas |
| --- | --- | --- | --- |
| **Session** (le cœur) | Tu démarres une session de création | Dock et barre de menus WorkOS, Spotlight, environnement (fond + ambiance), blocage des distractions, minuteur, bilan | Il ne remplace pas Windows en profondeur : à la fin de la session, tout redevient normal |
| **Bureau complet** (option) | Tu veux WorkOS tout le temps | En plus : barre Windows cachée, touche Windows → Spotlight/Démarrer, fond d'écran, barre verrouillée | — (c'est le mode actuel, rendu optionnel) |
| **Kiosque** (compte Creation) | Discipline maximale | Comme aujourd'hui (compte dédié, sorties protégées) | — |

Pourquoi : on garde la promesse « alternative à Windows pour un créateur », mais les morceaux fragiles ne sont actifs
que si tu les choisis. Une mise à jour de Windows ne peut plus « casser » ton PC au quotidien.

---

## 2. Le nouveau langage visuel (macOS 26 + visionOS)

### Règles tirées des Human Interface Guidelines
- **Deux couches.** Liquid Glass seulement pour la **couche des contrôles** (barre latérale, barre d'outils, dock, barre
  de menus, popovers, feuilles) ; le **contenu** utilise des matériaux standard (opaques ou presque). Apple : « Don't use
  Liquid Glass in the content layer ». Aujourd'hui, *toutes* nos cartes sont en verre → c'est la plus grosse différence
  visuelle de la v5 (et un gain de performance).
- **Verre « regular »** pour ce qui contient du texte (barres, popovers) ; **verre « clear »** seulement au-dessus de
  médias (lecteur vidéo, environnements), avec un voile sombre de 35 % si le fond est clair.
- **Structure de fenêtre macOS** : barre latérale à gauche (navigation, 2 niveaux maximum, icônes à la couleur
  d'accent, masquable) · barre d'outils en haut (titre court < 15 caractères, recherche, actions) · contenu ·
  inspecteur à droite au besoin. Pas de nom d'app comme titre.
- **Formes concentriques** : rayon intérieur = rayon extérieur − marge ; capsules pour les contrôles.
- **Typographie macOS** (en points) : Large Title 26/32 · Title 1 22/26 · Title 2 17/22 · Title 3 15/20 · Headline 13
  gras · Body 13/16 · Callout 12 · Subheadline 11 · Footnote 10 · Caption 10. Pas de graisses fines. Sur Windows (écran
  à 100 %), on applique un facteur ×1,15 pour garder la même taille perçue. La police reste Inter (SF Pro n'est pas
  autorisée hors des appareils Apple), réglée pour se rapprocher de SF.
- **Couleur** : une **couleur d'accent** choisie par toi (comme dans les Réglages du Mac) appliquée partout ; couleurs
  « vibrantes » pour le texte sur le verre (primaire / secondaire / tertiaire) ; clair / sombre automatique.
- **Icônes d'apps (macOS 26)** : carré arrondi, un fond (dégradé) + 1 ou 2 couches de premier plan aux bords nets,
  reflets et transparence ; variantes clair / sombre / teinté.
- **Barre de menus** : menu de l'app (À propos, Réglages… Ctrl+,, Masquer, Quitter) puis Fichier, Édition,
  Présentation, Fenêtre, Aide ; à droite les « extras » (minuteur, musique, Centre de contrôle, horloge).
- **Widgets** : tailles petite / moyenne / grande / très grande ; apparences couleur, teintée ou « clear ».

### Inspirations visionOS (Vision Pro)
- **Ornements** : des contrôles qui flottent juste sous/à côté d'une fenêtre (comme les commandes « À l'écoute » de
  Music). → Pour WorkOS : la **pilule de session** (minuteur, pause, musique) flotte sous la fenêtre active.
- **Profondeur pour la hiérarchie** : quand une feuille s'ouvre, la fenêtre derrière **recule** (légère réduction +
  voile), la feuille avance. Jamais de profondeur sur le texte.
- **Survol « regard »** : surbrillance douce de l'élément pointé (au lieu de notre inclinaison 3D, gardée en option).
- **Environnements** : un paysage + un son d'ambiance qui t'entourent. → Pour WorkOS : des **Environnements de
  concentration** (fond animé + ambiance sonore assortie + teinte de l'interface), utilisés aussi par l'écran de veille.
- **Confort** : pas de mouvement brusque en périphérie, tout le contenu important au centre.

### Ce qui ressort de Dribbble
- macOS : icônes en « vrais objets » en 3D douce, panneaux utilitaires sombres et compacts (style Raycast), tableaux
  très aérés, barre latérale translucide + contenu clair.
- visionOS : panneaux de verre dépoli très arrondis posés sur des photos plein écran, barres latérales d'icônes en
  verre, gros titres.

### Le nouveau logo (3 pistes à choisir, maquettes avant de coder)
1. **Prisme** : un prisme de verre qui décompose la lumière (créativité) sur fond sombre, en couches façon Icon Composer.
2. **Deux vitres** : deux plaques de verre superposées qui forment un « W », reflets et transparence.
3. **Objectif** : une lentille / diaphragme (focus) en verre, cœur coloré.
Chaque piste livrée en icône d'app (couches), en petit glyphe monochrome (barre de menus) et en variante sombre.

---

## 3. Comment on utilise WorkOS 5 (le parcours)
1. **Le matin** : WorkOS s'ouvre sur **Aujourd'hui** : ton objectif, tes échéances, tes défis, ta série, tes projets.
2. **Démarrer une session** : objectif + durée + projet + **environnement**. WorkOS ouvre les logiciels et fichiers du
   projet, lance l'ambiance ou ta musique, active le blocage et le minuteur.
3. **Pendant** : tu es dans tes logiciels ; le **Dock** et la **barre de menus** WorkOS sont là ; la pilule de session
   flotte ; **Spotlight** (Ctrl+Espace) pour tout ouvrir ; le Centre de contrôle et les notifications par-dessus.
4. **Pauses** : rythme Pomodoro, rappel des yeux, écran de veille sur l'environnement.
5. **Fin** : bilan (temps de création, focus, série, plante du jardin), « Reprendre où j'en étais » enregistré.
6. **Hors session** : Windows redevient normal (sauf si tu as choisi « Bureau complet »).

---

## 4. Architecture de l'interface v5

| Zone | v4 (aujourd'hui) | v5 |
| --- | --- | --- |
| Navigation | Barre d'onglets en haut | **Barre latérale** macOS (Aujourd'hui, Projets, Applications, Fichiers, Apprendre, Statistiques), personnalisable, masquable |
| Haut de l'écran | Barre WorkOS en verre (onglets, capsule d'état) | **Barre de menus** macOS : menu WorkOS, menus, extras à droite (session, musique, Centre de contrôle, horloge) |
| Accueil | Widgets + catégories + projets | **Aujourd'hui** : carte de session, widgets (taille macOS : S/M/L/XL), projets récents |
| Lanceurs | Catégories, palette, menu Démarrer, widget « lancement rapide » | **Spotlight** (recherche) + **Applications** (grille façon Launchpad, filtres par catégorie) + **Dock** |
| Dock | Barre en bas avec widgets | **Dock** macOS : icônes seules, grossissement au survol, points des apps ouvertes, séparateur, **piles** (Téléchargements = l'étagère actuelle, Projets) ; les widgets passent dans la barre de menus |
| Panneaux | Musique, Messages, IA, Centre de contrôle (fenêtres flottantes) | **Centre de contrôle** + **Centre de notifications** (à droite, avec widgets) ; Musique et Messages en fenêtres compactes ; **une seule IA** (panneau inspecteur à droite + mini-fenêtre flottante) |
| Réglages | Une longue page | **Fenêtre Réglages** façon macOS (barre latérale de catégories, recherche dans les réglages) |
| Cartes | Toutes en verre liquide | Matériau standard pour le contenu, verre réservé aux contrôles |

---

## 5. Fonctionnalités

### À ajouter
1. **Sessions** (fusionne objectif + Pomodoro + verrou + bilan) avec « Reprendre où j'en étais » par projet.
2. **Environnements** de concentration (fond animé ou photo + ambiance sonore + teinte), choisis au début d'une session.
3. **Barre de menus** WorkOS (dans WorkOS, et en option par-dessus les autres logiciels en mode Bureau complet).
4. **Centre de notifications** : rappels, trophées, téléchargements, messages, et widgets.
5. **Applications** (grille Launchpad) qui remplace les catégories de l'accueil.
6. **Piles dans le Dock** : Téléchargements (étagère actuelle), Projets récents.
7. **Pilule de session** flottante (ornement visionOS) : minuteur, pause, musique, fin de session.
8. **Couleur d'accent** et **fonds d'écran** (remplacent les 9 « thèmes » actuels).
9. **Nouvel accueil de premier lancement** en 3 écrans : profil créatif, logiciels, choix du mode (Session / Bureau complet).
10. **Libérer la mémoire** : les pages Musique / Messages / IA se mettent en veille après 10 min cachées (sauf si la
    musique joue) → objectif < 700 Mo pour WorkOS (aujourd'hui jusqu'à 3,9 Go mesurés).

### À retirer ou fusionner
| Élément | Décision | Pourquoi |
| --- | --- | --- |
| Barre d'onglets du haut | Retirée → barre latérale + barre de menus | Structure macOS |
| Catégories sur l'accueil, widget « Lancement rapide », palette séparée | Fusionnés → Spotlight + Applications | Trop de lanceurs qui se ressemblent |
| Cartes Musique + Ambiance séparées | Fusionnées → « Audio » (À l'écoute + ambiances) dans la barre de menus | Une seule place pour le son |
| 3 accès à l'IA (bulle, panneau, fenêtre) | Une IA : inspecteur + mini-fenêtre | Simplicité |
| Verre liquide sur toutes les cartes | Seulement sur les contrôles | Règle Apple, lisibilité, performance |
| Inclinaison 3D forte | Remplacée par une surbrillance au survol (inclinaison en option) | visionOS / macOS |
| XP + niveaux + score Focus + défis + série + jardin + trophées | Garder **série (avec gels)**, **jardin**, **trophées**, **1 défi du jour** ; XP/niveaux intégrés aux trophées | Trop de systèmes de récompense en même temps |
| Barre Windows cachée, touche Windows, place réservée, fond d'écran | Seulement en mode **Bureau complet** | Parties fragiles à chaque mise à jour de Windows |
| 9 thèmes de couleur | Remplacés par couleur d'accent + fonds d'écran + clair/sombre | Comme macOS |

### À garder tel quel (déjà solides)
Fichiers + Coup d'œil, Moniteur du PC, liens de confiance, navigateur supervisé, étagère (en pile du Dock), aperçus des
fenêtres, écran de veille, gels de série, sauvegardes automatiques, kiosque.

---

## 6. Étapes de réalisation (chacune avec captures pour validation)
| Étape | Contenu | Livrable à valider |
| --- | --- | --- |
| **0. Maquettes** | 4 écrans (Aujourd'hui, Applications, Projet, Réglages) + Dock + barre de menus + 3 logos, en maquette HTML | Tu choisis le logo et valides le style **avant** tout code |
| **1. Système de design** | Jetons (couleurs, typo macOS, rayons concentriques, matériaux), composants : Fenêtre, Barre latérale, Barre d'outils, Liste, Carte, Bouton, Contrôle segmenté, Popover, Feuille, Menu, Interrupteur | Page « catalogue de composants » |
| **2. Coquille** | Barre de menus, barre latérale, Dock v5 (grossissement, piles), Spotlight, Centre de contrôle + notifications | Captures + mesure processeur |
| **3. Pages** | Aujourd'hui, Applications, Projets, Fichiers, Apprendre, Statistiques, fenêtre Réglages | Captures de chaque page |
| **4. Sessions et environnements** | Démarrage de session, pilule de session, environnements, bilan, modes Session / Bureau complet / Kiosque | Démonstration d'une session complète |
| **5. Nettoyage et performance** | Retrait des éléments remplacés, migration des réglages v4 → v5, mise en veille des pages lourdes, tests, PROGRESSION, README | Mesures (processeur 0 % au repos, mémoire), tests verts |
| **6. Version 5.0.0** | Installateur, GitHub, notes de version | `WorkOS-Installation-5.0.0.exe` |

Tes données (projets, stats, série, trophées) sont conservées ; une sauvegarde est faite automatiquement avant la v5.

---

## 7. Décisions (validées le 8 décembre)
1. **Modèle** : hybride — les **sessions** au cœur, **Bureau complet** en option, kiosque inchangé.
2. **Barre de menus** : toujours dans WorkOS, et par-dessus les logiciels en mode Bureau complet.
3. **Récompenses** : simplifiées — série (avec gels), jardin, trophées, 1 défi du jour ; XP et niveaux intégrés aux trophées.
4. **Navigateur** : les deux — Chrome / Edge / Brave supervisé par défaut, navigateur intégré pour le kiosque et les panneaux.
5. **Logo** : à choisir sur les maquettes de l'étape 0.

Prochaine étape : **étape 0, maquettes** (4 écrans, Dock, barre de menus, 3 logos) à valider avant tout code.
