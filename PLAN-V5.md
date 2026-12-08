# WorkOS 5 — Plan de la refonte

> Document de planification, aucune ligne de code n'est encore écrite. Révisé le 8 décembre après les premières maquettes.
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

### Recommandation : un modèle hybride
| Mode | Quand | Ce que fait WorkOS | Ce qu'il ne touche pas |
| --- | --- | --- | --- |
| **Session** (le cœur) | Tu démarres une session de création | Barre WorkOS, lanceur (Ctrl Espace), écran de session, environnement (fond + ambiance), blocage des distractions, minuteur, bilan | Il ne remplace pas Windows en profondeur : à la fin de la session, tout redevient normal |
| **Bureau complet** (option) | Tu veux WorkOS tout le temps | En plus : barre Windows cachée, touche Windows → Spotlight/Démarrer, fond d'écran, barre verrouillée | — (c'est le mode actuel, rendu optionnel) |
| **Kiosque** (compte Creation) | Discipline maximale | Comme aujourd'hui (compte dédié, sorties protégées) | — |

Pourquoi : on garde la promesse « alternative à Windows pour un créateur », mais les morceaux fragiles ne sont actifs
que si tu les choisis. Une mise à jour de Windows ne peut plus « casser » ton PC au quotidien.

---

## 2. Le style : WorkOS reste WorkOS (révisé le 8 décembre)

> Première série de maquettes refusée : elle copiait macOS (barre de menus, boutons rouge/jaune/vert, fenêtre Réglages
> du Mac). **On garde la base visuelle actuelle de WorkOS** : fond clair pastel avec ses courbes, cartes en verre blanc,
> boutons noirs en pilule, barre du haut avec onglets, barre WorkOS en bas. « Comme Apple » veut dire **mieux placer
> et mieux présenter les choses**, pas copier leur apparence.

### Les principes d'Apple qu'on applique (l'organisation, pas le look)
- **Une chose principale par écran.** L'accueil met en avant *ce que tu fais maintenant* (reprendre ta tâche), le reste
  est secondaire. Aujourd'hui, Pomodoro, Musique, Défis, Projets et Catégories ont tous le même poids.
- **Un clic pour l'action la plus probable.** « Lancer la session » ouvre le bon logiciel et le bon fichier, lance le
  minuteur et l'ambiance d'un coup.
- **L'écran change selon le moment.** Avant la session : préparer. Pendant : le minuteur au centre, la tâche à gauche,
  l'ambiance et ce qui attend à droite ; le reste s'atténue. Après : le bilan.
- **Rien à remplir à la main** quand WorkOS peut le déduire (« À venir » vient des projets, « Tes logiciels » se trie seul).
- **Divulgation progressive** : les réglages rares vont dans « Avancé », la liste complète des logiciels dans le lanceur.
- **Un seul endroit par fonction** : un lanceur (Ctrl Espace), une place pour le son, une IA.
- **Réglages rangés par sujet** avec une recherche, chaque ligne alignée (libellé à gauche, contrôle à droite).

### Ce qu'on garde du style actuel
Couleurs (`--fond #eef1f7`, accent `#2f6bff`, taches bleu / rose / menthe / pêche, courbes), verre `.verre`, gros titres
très gras, boutons noirs en pilule, interrupteurs verts, onglets en segment, mode sombre existant.

### Le logo (choisi le 8 décembre)
**Deux vitres** : deux fenêtres en verre inclinées qui dessinent un W, **sur fond bleu WorkOS** (dégradé `#5b9bff` →
`#2f6bff` → `#1d4ed8`). Déclinaisons : icône d'app, variante sombre, petite icône de barre (vitres seules).

---

## 3. Comment on utilise WorkOS 5 (le parcours)
1. **Le matin** : WorkOS s'ouvre sur **Aujourd'hui** : ton objectif, tes échéances, tes défis, ta série, tes projets.
2. **Démarrer une session** : objectif + durée + projet + **environnement**. WorkOS ouvre les logiciels et fichiers du
   projet, lance l'ambiance ou ta musique, active le blocage et le minuteur.
3. **Pendant** : tu es dans tes logiciels ; la **barre WorkOS** est là avec le minuteur ; le **lanceur** (Ctrl+Espace) pour tout ouvrir ; le Centre de contrôle et les notifications par-dessus.
4. **Pauses** : rythme Pomodoro, rappel des yeux, écran de veille sur l'environnement.
5. **Fin** : bilan (temps de création, focus, série, plante du jardin), « Reprendre où j'en étais » enregistré.
6. **Hors session** : Windows redevient normal (sauf si tu as choisi « Bureau complet »).

---

## 4. Architecture de l'interface v5 (révisée)

| Zone | v4 (aujourd'hui) | v5 |
| --- | --- | --- |
| Haut de l'écran | Barre en verre : logo, onglets, icônes, heure | **Gardée** ; on ajoute la recherche (Ctrl Espace) ; les icônes rares passent dans les réglages |
| Accueil | Pomodoro, Musique, Défis, Projets, Catégories côte à côte | **Une carte principale « Reprendre là où tu t'es arrêté »** (tâche, logiciel + fichier, durée, ambiance, tâche suivante, minuteur intégré, bouton Lancer) ; à droite **À venir** et **Défi du jour** ; en bas **Tes projets** et **Tes logiciels** (les plus utilisés) |
| Session en cours | Bandeau d'objectif + Pomodoro sur l'accueil | **Écran de session** : minuteur au centre, tâche et sous-tâches à gauche, note rapide, ambiance et « en attente » (messages retenus) à droite ; dans la barre du bas, le logiciel de la session en avant et les autres atténués |
| Lanceurs | Catégories, palette, menu Démarrer, lancement rapide | **Un lanceur** (Ctrl Espace ou bouton de la barre) : recherche logiciels / projets / fichiers / actions, puis Récents et catégories |
| Projet | Page projet | Colonne d'identité (progression, **Lancer le projet**, logiciels et fichiers, temps de la semaine) + tableau des tâches ; « Lancer une session sur cette tâche » sur la carte en cours |
| Barre du bas | Barre WorkOS avec widgets | Gardée et simplifiée : logo, lanceur, logiciels ouverts, un widget (musique, ou minuteur pendant une session) |
| Réglages | Une longue page (lignes parfois écrasées) | Même page WorkOS, mais **sections à gauche + recherche**, lignes alignées, « Avancé » à part |
| Cartes | Toutes en verre | Toujours en verre (c'est l'identité de WorkOS) ; la carte principale un peu plus présente que les autres |

## 5. Fonctionnalités

### À ajouter
1. **Sessions** (fusionne objectif + Pomodoro + verrou + bilan) avec « Reprendre où j'en étais » par projet.
2. **Environnements** de concentration (fond animé ou photo + ambiance sonore + teinte), choisis au début d'une session.
3. **Écran de session** (minuteur au centre, tâche, note rapide, messages retenus jusqu'à la pause).
4. **Centre de notifications** : rappels, trophées, téléchargements, messages, et widgets.
5. **Applications** (grille Launchpad) qui remplace les catégories de l'accueil.
6. **Piles dans le Dock** : Téléchargements (étagère actuelle), Projets récents.
7. **Minuteur de session dans la barre du bas** quand tu es dans un logiciel.
8. **Accueil « Reprendre là où tu t'es arrêté »** et **À venir** calculé à partir des projets.
9. **Nouvel accueil de premier lancement** en 3 écrans : profil créatif, logiciels, choix du mode (Session / Bureau complet).
10. **Libérer la mémoire** : les pages Musique / Messages / IA se mettent en veille après 10 min cachées (sauf si la
    musique joue) → objectif < 700 Mo pour WorkOS (aujourd'hui jusqu'à 3,9 Go mesurés).

### À retirer ou fusionner
| Élément | Décision | Pourquoi |
| --- | --- | --- |
| Catégories sur l'accueil, widget « Lancement rapide », palette séparée | Fusionnés → Spotlight + Applications | Trop de lanceurs qui se ressemblent |
| Cartes Pomodoro + Musique + Ambiance de l'accueil | Fusionnées dans la carte « Reprendre » et l'écran de session ; la musique reste dans la barre du bas | Une seule place pour le son et le temps |
| 3 accès à l'IA (bulle, panneau, fenêtre) | Une IA : inspecteur + mini-fenêtre | Simplicité |
| Inclinaison 3D forte | Plus discrète, réglable | Lisibilité |
| XP + niveaux + score Focus + défis + série + jardin + trophées | Garder **série (avec gels)**, **jardin**, **trophées**, **1 défi du jour** ; XP/niveaux intégrés aux trophées | Trop de systèmes de récompense en même temps |
| Barre Windows cachée, touche Windows, place réservée, fond d'écran | Seulement en mode **Bureau complet** | Parties fragiles à chaque mise à jour de Windows |

### À garder tel quel (déjà solides)
Fichiers + Coup d'œil, Moniteur du PC, liens de confiance, navigateur supervisé, étagère (en pile du Dock), aperçus des
fenêtres, écran de veille, gels de série, sauvegardes automatiques, kiosque.

---

## 6. Étapes de réalisation (chacune avec captures pour validation)
| Étape | Contenu | Livrable à valider |
| --- | --- | --- |
| **0. Maquettes** | Accueil, Session, Lanceur, Projet, Réglages + logo, dans le style WorkOS | v1 refusée (trop macOS) ; **v2 à valider** |
| **1. Nouveau logo + composants** | Logo Deux vitres bleu partout (icône, installateur, barre), composants réutilisables (carte principale, lignes de réglage, puces) | Captures |
| **2. Accueil et session** | Carte « Reprendre », À venir, écran de session, minuteur dans la barre du bas | Captures + mesure processeur |
| **3. Lanceur, projet, réglages** | Lanceur Ctrl Espace, page projet, réglages par sections avec recherche | Captures de chaque page |
| **4. Environnements et bilan** | Ambiance + fond par session, bilan de fin, modes Session / Bureau complet / Kiosque | Démonstration d'une session complète |
| **5. Nettoyage et performance** | Retrait des éléments remplacés, migration des réglages v4 → v5, mise en veille des pages lourdes, tests, PROGRESSION, README | Mesures (processeur 0 % au repos, mémoire), tests verts |
| **6. Version 5.0.0** | Installateur, GitHub, notes de version | `WorkOS-Installation-5.0.0.exe` |

Tes données (projets, stats, série, trophées) sont conservées ; une sauvegarde est faite automatiquement avant la v5.

---

## 7. Décisions (validées le 8 décembre)
1. **Modèle** : hybride — les **sessions** au cœur, **Bureau complet** en option, kiosque inchangé.
2. **Style** : on garde l'apparence de WorkOS ; pas de barre de menus façon Mac (décision du 8 décembre, remplace le choix précédent).
3. **Récompenses** : simplifiées — série (avec gels), jardin, trophées, 1 défi du jour ; XP et niveaux intégrés aux trophées.
4. **Navigateur** : les deux — Chrome / Edge / Brave supervisé par défaut, navigateur intégré pour le kiosque et les panneaux.
5. **Logo** : Deux vitres, sur fond bleu.

Prochaine étape : **valider les maquettes v2** (style WorkOS, meilleure organisation), puis étape 1.
