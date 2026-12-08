# Recherche : applis similaires à WorkOS (8 décembre 2026)

Ce qui marche et ce qui ne marche pas chez les applis de focus, les bureaux alternatifs à Windows et les lanceurs, et ce que WorkOS en tire.

## Applis de focus et de blocage

| Appli | Ce qui marche | Ce qui ne marche pas |
| --- | --- | --- |
| [Cold Turkey](https://www.techradar.com/reviews/cold-turkey) | Très strict : une fois un blocage lancé, impossible de l’arrêter avant la fin ; bloque sites **et** applis ([avis Trustpilot](https://ca.trustpilot.com/review/getcoldturkey.com)). | Prix qui augmente, extension Chrome qui ferme Chrome, blocage parfois lent ou peu fiable selon certains avis ([MakerStack](https://makerstack.co/reviews/cold-turkey-blocker-review/)). |
| [Freedom](https://alternativeto.net/software/macfreedom/about) | Sessions planifiées, synchronisation entre appareils. | Interface jugée trop simple et confuse, version gratuite limitée, **CPU élevé** avec beaucoup de filtres, sites bloqués sur un appareil mais pas sur un autre ([Freedom](https://freedom.to/blog/freedom-vs-opal-vs-blocksite-which-one-should-you-choose/)). |
| [Opal](https://www.opal.so/blog/opal-vs-freedom) | Le **design** est ce qui est le plus loué : attrayant, intuitif, motivant. | Cher (≈ 20 $/mois), iPhone seulement ([Asian Efficiency](https://www.asianefficiency.com/productivity/freedom-vs-opal/)). Plainte n° 1 dans tout le secteur : abonnements et facturation surprise ([Unstar](https://unstar.app/blog/opal-forest-freedom-one-sec-jomo-screen-time-apps-ranked-2026)). |
| [Forest](https://bootcamp.uxdesign.cc/how-a-top-rated-productivity-app-forest-uses-gamification-to-retain-users-9345f6867a2d) | Récompense **visuelle** : un arbre pousse pendant la concentration et fane si tu pars. | Le développeur lui-même dit que la gamification seule ne suffit pas ([App Store](https://apps.apple.com/au/story/id1457945056)) ; l’extension navigateur ne bloque que des sites. |

## Bureaux qui remplacent Windows

| Appli | Ce qui marche | Ce qui ne marche pas |
| --- | --- | --- |
| [Cairo Desktop](https://www.ghacks.net/2021/06/01/cairo-is-a-free-desktop-shell-for-windows/) | Quasi-remplacement complet de l’Explorateur. | Conflit avec la barre des tâches de Windows 11, notifications perdues ([deskmodder](https://www.deskmodder.de/blog/2020/02/11/cairo-desktop-windows-10-und-7-shell-ersatz-mit-vielen-raffinessen)), plantages au démarrage ([Online Tech Tips](https://www.online-tech-tips.com/7-best-windows-alternative-shell-replacement-programs/)). |
| [Seelen UI](https://github.com/eythaann/seelen-ui) | Bureau complet en technologies web (comme WorkOS), dock, widgets. | Fonctionne mieux en administrateur ; peu de mesures de performance publiées. |
| [Playnite plein écran](https://sites.google.com/view/motion-shell/help/manuals/setting-playnite-as-the-shell) | Utilisé comme « console » à la place du bureau. | Bricolage communautaire ; problèmes de manette après veille, mise en page sur petits écrans ([notes 10.33](https://www.softpedia.com/progChangelog/Playnite-Changelog-257060.html)). |
| Shells personnalisés en général | — | **Le volume, le Wi-Fi, la batterie et les notifications disparaissent** car ils font partie de l’Explorateur ([Eleven Forum](https://www.elevenforum.com/t/custom-user-interface-gpo.33571/latest), [Microsoft](https://learn.microsoft.com/da-dk/windows/win32/shell/notification-area), [Cairo #50](https://github.com/cairoshell/cairoshell/issues/50)). |

## Lanceurs

[Flow Launcher](https://www.digitalcitizen.life/what-is-flow-launcher-and-how-to-open-anything-on-windows-with-a-keystroke/), [PowerToys Run](https://windowsnews.ai/article/powertoys-093-supercharges-command-palette-but-flow-launcher-remains-the-king-of-windows-launchers.378624) et [Raycast](https://zenn.dev/yahat/articles/c928bf7a5d1fff?locale=en) : un **raccourci clavier** (Alt+Espace) ouvre une barre où l’on tape quelques lettres pour lancer n’importe quoi ; la vitesse de recherche est ce qui fait la différence.

## Performance

Le guide officiel d’[Electron](https://www.electronjs.org/docs/latest/tutorial/performance) : charger le code seulement quand il sert, profiler. Le flou d’arrière-plan coûte des passes de rendu en plus : en limiter le nombre ([web.dev](https://web.dev/articles/backdrop-filter)).

## Ce que WorkOS en tire (version 1.2)

| Leçon | Dans WorkOS |
| --- | --- |
| Un bureau alternatif ne doit jamais montrer le bureau Windows | WorkOS reste **le fond de l’écran** : quand tu lances une app, elle passe devant WorkOS, qui ne se cache plus. Écran de lancement immédiat (« Ouverture de Photoshop… ») jusqu’à l’arrivée de la fenêtre. |
| Les shells perdent volume, Wi-Fi, batterie, alimentation | **Centre de contrôle** dans la barre du haut : volume, muet, Wi-Fi, batterie, veille / redémarrer / éteindre / se déconnecter. |
| Il faut un explorateur de fichiers | Appli **Fichiers** intégrée (lecteurs, dossiers rapides, recherche, aperçu, ouvrir, renommer, nouveau dossier, corbeille) + l’Explorateur Windows dans le catalogue. |
| Lancer vite au clavier (Flow, PowerToys Run) | **Palette de commandes** : Alt+Espace partout, tape quelques lettres → logiciels, projets, sites, fichiers récents, actions. |
| La stricte réussite de Cold Turkey | **Verrou de session** optionnel : impossible de quitter WorkOS avant la fin choisie (sauf code de secours). |
| La récompense visuelle de Forest | Une **plante** pousse pendant chaque pomodoro et fane si tu pars te distraire ; ton **jardin** est dans Stats. |
| Opal gagne par le design ; plainte n° 1 = abonnements | WorkOS reste gratuit et local, sans compte ni abonnement. |
| Freedom : CPU élevé | Optimisations mesurées (voir PROGRESSION.md). |

## Interface : ce qui donne la sensation « produit Apple »

| Source | Ce qui marche |
| --- | --- |
| [Apple, Human Interface Guidelines : Motion](https://developer.apple.com/design/human-interface-guidelines/motion) et [WWDC23 « Animate with springs »](https://developer.apple.com/videos/play/wwdc2023/10158/) | Le mouvement suit le geste et reste bref et précis. Peu d’animation sur les actions fréquentes. Des ressorts (pas forcément rebondissants) qui imitent les objets réels et qu’on peut interrompre. Respecter « Réduire les animations ». |
| [Apple, Liquid Glass (WWDC25)](https://developer.apple.com/videos/play/wwdc2025/219/) et [communiqué](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) | Effet de lentille, reflets qui bougent, matière qui s’adapte à ce qui est derrière pour rester lisible, éléments qui « se soulèvent » au toucher. |
| [Raycast, « A fresh look and feel »](https://www.raycast.com/blog/a-fresh-look-and-feel) et [Linear, refonte](https://linear.app/now/behind-the-latest-design-refresh) | Rapide, simple, agréable jusque dans les petits détails ; contraste adouci, bords arrondis. |
| Guides d’interaction ([liste de micro-interactions](https://dev.to/raxxostudios/the-micro-interactions-i-add-last-that-make-a-ui-feel-fast-1eo4), [ux au-delà de la vitesse brute](https://virtuslab.com/blog/software-development/ux-patterns-beyond-raw-performance)) | Réagir dès l’appui, pas au relâchement. Montrer le résultat tout de suite (interface optimiste). Des squelettes plutôt que des roues qui tournent. ~150 ms pour un survol, 250–300 ms pour un panneau. |

## Ce que WorkOS en tire (finition)

| Leçon | Dans WorkOS |
| --- | --- |
| Réagir dès l’appui | Tous les boutons s’enfoncent légèrement à l’appui et rebondissent au relâchement. |
| Mouvement qui suit le geste | Les pages arrivent du côté de l’onglet choisi (à droite si tu vas vers la droite), avec un ressort. |
| Interface optimiste | Cocher une tâche est instantané : la coche se dessine, un trait glisse sur le texte, le son part tout de suite. |
| Squelettes | Fichiers montre la forme des éléments pendant le chargement. |
| Détails agréables | Les compteurs (score, temps, série) roulent jusqu’à leur valeur, les anneaux se remplissent. Les notifications arrivent en capsule avec une icône qui pivote. |
| Matière en verre lisible | Infobulles en verre (au lieu des bulles grises de Windows), barres de défilement fines façon macOS, Centre de contrôle et fenêtres en vrai verre dépoli. |
| Quick Look | **Coup d’œil** : barre d’espace sur un fichier dans Fichiers pour le voir en grand (image, vidéo, texte, code), flèches pour passer au suivant. |
| Activités en direct | Pendant un Pomodoro, le temps restant et un petit anneau apparaissent dans la capsule d’état, en haut à droite. |
| Respect de « Réduire les animations » | WorkOS suit le réglage d’accessibilité de Windows. |

## Version 1.3 : fluidité et motivation

| Source | Leçon | Dans WorkOS |
| --- | --- | --- |
| [Adobe, la friction créative](https://www.adobe.com/ai/research/202607/why-creative-friction-can-lead-to-better-outcomes.html), [Forrester pour Adobe, fragmentation](https://www.adobe.com/content/dam/cct/creativecloud/business/teams/whitepapers/pdf/fragmentation-greatest-frustration.pdf) | Ce qui fatigue les créatifs, ce sont les tâches d’organisation (fichiers, téléchargements, passer d’un outil à l’autre), pas la création elle-même. | Étagère des téléchargements (glisser dans le logiciel, ranger dans le projet), banques de sons/images autorisées, liens de confiance, appli déjà ouverte ramenée devant, IA flottante au-dessus des logiciels, vidéo flottante. |
| [Duolingo, recherche sur la série](https://blog.duolingo.com/duolingo-streak-research/), [Duolingo, améliorer la série](https://blog.duolingo.com/improving-the-streak/) | Une série de 7 jours rend 2,4 fois plus probable le retour le lendemain ; la souplesse (gel de série) évite d’abandonner après un jour raté. | Gel de série (1 par semaine de série, 2 au plus), rappel du soir, temps restant affiché dans la pastille Série. |
| [Orca (PR 36519)](https://github.com/stablyai/orca/pull/36519), [Freedom (issue 1326)](https://github.com/solardev-xyz/freedom-browser/issues/1326) | Google refuse les navigateurs qui se font passer pour un autre ; l’identité honnête passe. | Connexion Google honnête (1.2.2) ; option navigateur réel (Chrome, Edge, Brave) supervisé. |

## Version 1.4 : refonte façon iOS

| Source | Ce qui en est tiré |
| --- | --- |
| [liquidGL (naughtyduk, MIT)](https://github.com/naughtyduk/liquidGL) | Paramètres du verre : biseau (bevelWidth 0,15, bevelDepth), réfraction et grossissement légers, aberration, inclinaison au survol (tiltFactor 5°, tiltEase 400 ms). Le rendu WebGL de toute la page étant trop lourd pour chaque panneau, ces réglages sont appliqués à la technique SVG de WorkOS. |
| [Apple, WWDC25 « Get to know the new design system »](https://developer.apple.com/videos/play/wwdc2025/356/), [communiqué Apple](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) | Formes concentriques, capsules pour les contrôles, titres plus marqués, verre réservé à la couche de contrôle (barres, menus), reflets qui réagissent au mouvement. |
| [Kenney, Interface Sounds (CC0)](https://kenney.nl/assets/interface-sounds) | Sons d’interface enregistrés, libres de droits. |
