# WorkOS — Progression

Ce fichier explique en français simple où en est la construction de WorkOS, les décisions prises et les bugs connus.

## Récap final (lis-moi d’abord)

**Les 9 phases sont terminées** (+ ta demande d’installer les logiciels manquants d’un clic), la **version 1.1** ajoute tes modifications du 8 décembre et la **version 1.2** ajoute l’explorateur de fichiers, le centre de contrôle, la palette, le lancement sans voir le bureau et une grosse optimisation (voir plus bas). Chaque phase a son commit Git : tu peux revenir en arrière à tout moment.

### Ce qui marche

Lanceur en verre liquide fidèle à la maquette, détection de tes logiciels (Unreal 5.8, UEFN, Blender, Maya, 3ds Max, Photoshop, Premiere, OBS, VS Code… trouvés sur ton PC), installation des logiciels manquants, projets et tâches, Pomodoro avec plante, barre WorkOS en verre, explorateur de fichiers, centre de contrôle, palette Ctrl+K, musique et 9 sons d’ambiance générés, navigateur limité aux sites autorisés, YouTube « tutos seulement » avec pénalités, assistant IA (Claude, ChatGPT, Gemini) avec capture d’écran, suivi du temps, stats, score Focus, XP, niveaux, défi du jour, séries, 23 badges, mot de passe avec code de secours, réglages, mode verrouillé (scripts prêts), installateur `.exe`.

Vérifié : 23 tests automatiques (`npm test`), vérification TypeScript, captures d’écran automatiques de chaque écran (données de test séparées), test du blocage du mot de passe et du code de secours, surveillance du mode verrouillé en simulation, lancement de l’app installable.

### Code source sur GitHub

Dépôt privé : https://github.com/nathanchalifoux2006-hash/work-os. Chaque mise à jour de WorkOS y est envoyée.

### Comment lancer l’app

- **Version installable** : double-clique sur `dist\WorkOS-Installation-1.7.9.exe` (Windows peut dire « Windows a protégé votre ordinateur » → « Informations complémentaires » → « Exécuter quand même », l’app n’étant pas signée).
- **Version de développement** : dans ce dossier, `npm run dev` (verrouillage toujours désactivé).

### Ce que tu dois faire toi-même

1. **Choisir ton mot de passe** au premier lancement, et **noter le code de secours sur papier**.
2. Mettre les **adresses de ton Omnivox / Léa et de ton Moodle** (Réglages → École).
3. Te connecter une fois à Claude, ChatGPT et Gemini dans le panneau IA.
4. Si tu veux le mode verrouillé : lire le README (section 5), lancer **toi-même** `installer-kiosque.ps1` en administrateur, puis **tester les 6 sorties** (README, section 6) avant de t’en servir pour de vrai.

Je n’ai **jamais** activé le mode verrouillé, ni touché à ton compte Windows, à tes fichiers ou à tes logiciels, ni installé de logiciel de création.

## En attente de ta permission

- **Signature Widevine (optionnelle)** : la version installée utilise Electron castLabs (Widevine). Si Spotify, Apple Music ou Deezer refusent de lire dans l’app *installée* (message « protected content »), il faut signer l’app une fois avec un compte gratuit castLabs EVS (je ne peux pas créer de compte à ta place) :
  1. `pip install --upgrade castlabs-evs`
  2. `python -m castlabs_evs.account signup` (crée ton compte gratuit)
  3. `python -m castlabs_evs.vmp sign-pkg dist\win-unpacked` puis `npx electron-builder --win --prepackaged dist\win-unpacked`

Si une action est bloquée (droits administrateur, contrôle de sécurité), elle est notée ici avec la commande exacte, et le travail continue sur autre chose en attendant.

## Plan

| Phase | Contenu | État |
| --- | --- | --- |
| 0 | Préparation : outils, structure du projet, plan | Terminée |
| 1 | Lanceur : animation, écran principal, catalogue, détection, logos, sons, recherche, favoris, ajout manuel | Terminée |
| 2 | Projets : espace Projets, lancement des fichiers, sections, tâches, % de complétion, projets récents | Terminée |
| 2b | Installer un logiciel manquant d’un clic (ta demande du 7 décembre) | Terminée |
| 3 | Focus : objectif de session, Pomodoro, mini-barre, raccourci global, musique, sons d’ambiance | Terminée |
| 4 | Navigateur et IA : navigateur intégré, sites autorisés, école, YouTube « tutos seulement », assistant IA | Terminée |
| 5 | Suivi : temps par logiciel/projet/site, tableau de bord, score Focus, XP, défis, séries, badges | Terminée |
| 6 | Mot de passe : création, hash, code de secours, réglages protégés, anti-impulsion | Terminée |
| 7 | Verrouillage : scripts du mode kiosque (prêts mais jamais exécutés par Claude), blocage des touches, surveillance | Terminée |
| 8 | Finitions : installateur .exe, README, performances | Terminée |

## Phase 0 — Préparation

- Ton PC : **Windows 10 Pro** (édition Professionnel, version 25H2). Node.js et Git n’étaient pas installés : installés avec `winget` (Node.js 26 LTS, Git 2.56).
- Les outils de compilation C++ de Visual Studio 2026 sont présents (utile pour les modules natifs).
- La maquette de référence a été récupérée depuis ton artifact Design « WorkOS — Maquette de l’accueil » (planche « Verre liquide blanc ») et copiée dans `reference/maquette-workos.dc.html`. La planche « Tableau de performance » est aussi copiée (`reference/maquette-stats.dc.html`) pour inspirer l’onglet Stats.

### Stack choisie

Celle demandée : **Electron + React + TypeScript + Vite** (via `electron-vite`), **Tailwind CSS**, **Framer Motion**, **SQLite** (`better-sqlite3`). Pas de changement : elle convient bien au projet.

- `better-sqlite3` version 13 fournit un binaire précompilé compatible avec Electron : pas besoin de compiler.
- Mot de passe : `bcryptjs` (bcrypt en JavaScript pur, aucun module natif à compiler).
- Police Inter : paquet `@fontsource/inter` (licence OFL), incluse dans l’app, sans Internet.

### Pourquoi des scripts PowerShell

Electron ne sait pas tout faire seul sous Windows. Trois petits scripts dans `scripts/` s’en chargent :

- `fenetres.ps1` : reste ouvert en arrière-plan ; lit la fenêtre active (pour le suivi du temps), liste les fenêtres ouvertes (rangée « Ouverts en ce moment »), ramène une fenêtre au premier plan, envoie les touches média (lecture/pause/suivant) et lit le morceau en cours (contrôles média de Windows).
- `scanner-logiciels.ps1` : lit (sans rien modifier) les programmes installés dans le registre, le menu Démarrer et le Microsoft Store.
- Les scripts du mode kiosque viendront en phase 7.

## Phase 1 — Lanceur

Fait :

- Animation de démarrage « WorkOS » (2,7 s) : lettres tracées en trait lumineux, remplies puis illuminées, son doux ; un clic ou une touche la passe. Le scan des logiciels tourne pendant l’animation.
- Premier lancement : choix du mot de passe puis code de secours affiché une seule fois (le module complet est prêt ; il sera finalisé en phase 6).
- Écran d’objectif « Qu’est-ce que tu crées aujourd’hui ? » (durée et catégorie optionnelles).
- Écran d’accueil fidèle à la maquette : capsule de verre, onglets avec pastille qui glisse en rebondissant, message selon l’heure, objectif du jour, trois pastilles en anneau, catégories en cartes de verre, panneau des logiciels (10 max, apparition un par un), Pomodoro.
- Détection des logiciels : registre (4 clés Uninstall), menu Démarrer, chemins probables, bibliothèques Steam, Microsoft Store, fichier `LauncherInstalled.dat` d’Epic (Unreal Engine + Fortnite/UEFN). Sur ton PC le scan prend environ 1,5 s.
- Unreal Engine : si plusieurs versions sont installées, un petit menu demande laquelle ouvrir.
- Logos : icône de l’exécutable quand le logiciel est installé ; sinon logo local (`assets/logos/`, 56 logos) en gris ; sinon initiales. Si l’exe n’a qu’une icône Windows générique (ex. Unreal Engine, Roblox Studio), le logo de la marque est utilisé.
- Survol : la tuile monte et s’incline en 3D en suivant la souris, halo, petit « tick ». Clic : effet ressort, « pop », l’icône grossit et s’estompe. Non installé : secousse et message « Pas installé ».
- Recherche : taper n’importe où filtre les logiciels (Entrée lance le premier résultat, Échap efface).
- Favoris (clic droit → Épingler), masquer un logiciel (clic droit, mot de passe), ajout manuel d’un .exe (bouton +, mot de passe), bouton Re-scanner.
- « Ouverts en ce moment » : les fenêtres des logiciels du catalogue, un clic ramène la fenêtre au premier plan.
- Navigation au clavier (flèches entre les tuiles, Entrée, Échap).
- Thème sombre « verre fumé » (réglage `theme.mode` : clair, sombre ou auto selon l’heure) et mode nuit (tons chauds à partir de 21 h).
- Effets de verre allégés automatiquement si l’affichage descend sous 40 images/seconde.
- Sons de l’interface générés avec la Web Audio API (aucun fichier). Tu peux les remplacer en mettant `tick.mp3`, `pop.mp3`, `whoosh.mp3`… dans `sons/ui/`.

Décisions :

- Thème par défaut : **clair** (la maquette). Le sombre automatique reste disponible dans les réglages.
- Les logos viennent du paquet npm **Simple Icons** (licence CC0). Pour les logiciels absents de Simple Icons (Adobe, Microsoft Office, etc.) : icône de l’exe si installé, sinon initiales colorées comme dans la maquette.
- `Blender (Grease Pencil)` dans Animation 2D ouvre Blender.

Tests : 22 tests automatiques (`npm test`) sur la logique (sites autorisés, YouTube, score, séries, détection). Vérification visuelle par captures automatiques (`scripts/tester-captures.ps1`, données de test séparées de tes vraies données).

## Phase 2 — Projets

Fait :

- Onglet Projets : cartes (icône du logiciel, tâches, barre de progression, bouton Lancer), archive des projets terminés, création d’un projet (nom, couleur, logiciel principal, fichier ou dossier).
- Les 3 premiers projets en cours apparaissent en haut de l’accueil.
- Détail d’un projet : couverture (image choisie ou capture d’une fenêtre ouverte, ex. ta scène Unreal), plusieurs fichiers à lancer, version d’Unreal choisie par projet, sections renommables, tâches avec échéance optionnelle, glisser-déposer pour réordonner, anneau animé de % par section et pour le projet, confettis + son à 100 %, petite animation et son « coche » en cochant.
- « Lancer » ouvre le fichier dans le bon logiciel (.uproject → la bonne version d’Unreal, .uefnproject → UEFN, sinon le logiciel principal ou le programme associé par Windows) et rend le projet « actif » (son temps sera compté en phase 5).
- Projets récents détectés : fichiers `EditorSettings.ini` d’Unreal et d’UEFN, dossier `Documents\Fortnite Projects`, `recent-files.txt` de Blender, fichiers récents de Windows (.blend, .psd, .prproj, .aep, .kra, .spp…). L’app propose « Ajouter ce projet ? » (Oui / Non, le Non est retenu).
- Sections par défaut selon le logiciel (ex. Unreal : Level design, Éclairage, Cinématique, Son, Rendu).

Décisions :

- Les couvertures sont redimensionnées (960 px de large) et stockées dans la base SQLite : pas de fichiers éparpillés.
- Supprimer un projet efface seulement ses données dans WorkOS, jamais tes fichiers.

## Phase 2b — Installer un logiciel manquant (ta demande)

Fait :

- Clic sur un logiciel grisé : petite secousse, puis une fenêtre « Installer … » s’ouvre.
- Si un paquet officiel **winget** existe (55 logiciels, identifiants vérifiés un par un le 7 décembre 2026) : bouton **Installer**, barre de progression, bouton Annuler, nouveau scan automatique à la fin et bouton « Lancer ».
- Sinon (logiciels payants ou avec compte : Adobe, Autodesk, Maxon, DaVinci Resolve, FL Studio…) : bouton **Page officielle**, ouverte dans le navigateur de WorkOS (le site est autorisé pendant 1 h).
- Unreal Engine et UEFN : installe le lanceur Epic Games, avec une note qui explique où cliquer ensuite.
- La liste est dans `config/installation.json` (modifiable). Un test vérifie que chaque logiciel du catalogue a une façon officielle de s’installer.

À savoir :

- winget peut ouvrir la fenêtre Windows « Contrôle de compte d’utilisateur » : accepte-la. Sur le compte « Création » (mode verrouillé), elle demandera le mot de passe d’un compte administrateur : c’est voulu, ça empêche d’installer n’importe quoi en douce.
- Aucun logiciel n’a été installé pendant les tests : seules les fenêtres ont été vérifiées.

## Phase 3 — Focus

Fait :

- **Objectif de session** : écran de démarrage (texte, projet et tâches du jour, durée visée, catégorie), affiché sous le message d’accueil, en bandeau sur les autres onglets et dans la mini-barre. Bouton « Respirer 1 minute d’abord ».
- **Pomodoro** géré par le cœur de l’app (il continue même si tu changes d’onglet ou de fenêtre) : 25/5/15 min par défaut, longue pause toutes les 4 sessions, son + notification Windows à chaque fin de période, pomodoros enregistrés dans la base.
- **Écran de pause** plein écran (option) : minuteur, un conseil qui change (eau, étirements, yeux, épaules, posture), bouton « Respirer 1 minute », bouton « Passer ».
- **Mini-barre flottante** : apparaît au-dessus de tes logiciels quand tu quittes WorkOS (minuteur + pause/lecture, objectif, contrôles musique, bouton Accueil). Déplaçable, réductible en pastille, se cache toute seule devant un logiciel en plein écran. Raccourci global **Ctrl+Maj+Espace** pour revenir à l’accueil.
- **Musique** : Spotify, Apple Music, YouTube Music, Deezer, SoundCloud, Tidal, Amazon Music ; logo en couleur si l’app de bureau est installée (elle est lancée), sinon version web dans le navigateur de WorkOS. Mini-lecteur : titre et artiste en cours lus dans les contrôles média de Windows, boutons précédent / lecture / suivant (touches média).
- **Sons d’ambiance** : pluie, café, forêt, feu de cheminée, vagues, lofi, bruits blanc, rose et brun. Chaque son a son volume, on peut les mélanger, fondus en entrée et en sortie, préréglages (4 fournis + les tiens), volumes retrouvés au prochain lancement.
- **Bien-être** : rappel 20-20-20 pour les yeux (compté seulement quand tu es actif au clavier ou à la souris), respiration guidée d’une minute (bulle de verre), conseils regroupés dans les pauses.
- **Filtre de nuit sur tout l’écran** (option `nuit.filtreEcran`, désactivée par défaut) : voile chaud par-dessus tout, mis en pause automatiquement dans DaVinci Resolve, Photoshop, Lightroom, Substance et Nuke.

Décisions :

- Les sons d’ambiance sont **générés par le code** (Web Audio) au lieu d’être téléchargés : aucun problème de licence, aucun fichier, et ils tournent en boucle sans couture. Tu peux mettre tes propres sons dans `sons/ambiance/` (pluie.mp3, cafe.mp3…) : ils remplacent les sons générés.
- **Protection anti-copie (Widevine)** : Spotify, Apple Music, Deezer, Tidal et Amazon Music web en ont besoin, et l’Electron standard ne l’a pas. La version castLabs d’Electron demande un compte et une signature spéciale (service EVS) : pas faisable proprement sans toi. Choix : WorkOS privilégie les apps de bureau (installables d’un clic grâce à la phase 2b) ; YouTube Music et SoundCloud web marchent sans Widevine. Pour essayer castLabs plus tard : remplacer `electron` par `electron` de castLabs (`github:castlabs/electron-releases`) puis signer avec `castlabs-evs`.

## Phase 4 — Navigateur et IA

Fait :

- **Navigateur intégré** (bouton globe en haut) : onglets, précédent, suivant, recharger, barre d’adresse (taper des mots lance une recherche de tuto sur YouTube). C’est le seul navigateur en mode verrouillé. Les pages restent ouvertes quand tu changes d’onglet WorkOS.
- **Sites autorisés** : liste dans `config/sites.json` (+ sous-domaines), modifiable seulement avec le mot de passe (Réglages, phase 6). S’y ajoutent automatiquement : les IA, Teams et Office en ligne, tes outils d’école (`config/ecole.json`), les services de musique web et YouTube (tutos seulement). Seules les **pages** sont filtrées : les images, vidéos et scripts des sites autorisés passent.
- **Page « Site bloqué »** animée (domaine + rappel de ton objectif) avec bouton Retour et **accès temporaire de 10 min** avec le mot de passe.
- **Téléchargements** (ex. depuis une page officielle d’installation) : rangés dans `Téléchargements\WorkOS`, progression et bouton « Ouvrir ».
- **YouTube « tutos seulement »** : plus d’accueil, de Shorts, de recommandations, de commentaires ni d’écran de fin. Les Shorts sont convertis en vidéo normale (donc vérifiés). Pour chaque vidéo, WorkOS relit la page et récupère la **catégorie officielle**, le titre et la description, puis applique les règles de `config/youtube.json` :
  - Éducation, Howto & Style, Science & Technologie → tuto.
  - Jeux vidéo, Divertissement, Musique, Humour, Sport, Blogs… → divertissement, sauf mots-clés de tuto forts (tutorial, UEFN, Verse, Blueprint, Blender…).
  - En cas de doute → petit message « Reste concentré », sans punition.
  - Divertissement → avertissement de 10 s « Ce n’est pas un tuto, tu reviens ? ». Si tu restes : YouTube se ferme et est bloqué **30 min** (60 min la 2e fois de la journée), avec compte à rebours dans l’onglet Tutos. Le mot de passe ne lève pas la pénalité (réglable : `motDePasseLevePenalite`).
  - YouTube Music n’est pas concerné.
- **Onglet Tutos** : grande barre de recherche, idées de recherches, historique des tutos regardés (temps compté et rattaché au projet actif), raccourcis vers les sites de documentation.
- **Assistant IA** : bulle de verre en bas à droite (ou **Ctrl+Maj+A**), panneau qui glisse avec Claude, ChatGPT et Gemini (`config/ia.json`), sessions gardées (connexion une seule fois), panneau redimensionnable (bord gauche), **détachable** en fenêtre flottante au-dessus d’Unreal ou de Blender, bouton **Capture** (l’écran sans le panneau est copié puis collé dans la conversation), glisser-déposer d’images dans la conversation.

À savoir :

- Connexion Google dans les fenêtres intégrées : WorkOS se présente comme un Chrome normal (sans la mention « Electron »), ce qui suffit en général. Si Google refuse quand même (« navigateur non sécurisé ») : pour Claude et ChatGPT, utilise « Continuer avec l’e-mail » ; pour Gemini, connecte-toi une fois depuis ton compte principal Windows n’aidera pas (sessions séparées) → l’alternative fiable est de te connecter avec un **mot de passe d’application** ou une clé d’accès (passkey) Google. Noté pour test de ton côté.
- La liste des sites autorisés n’accepte que des noms de domaine valides (ex. `docs.unrealengine.com`).

## Phase 5 — Suivi et motivation

Fait :

- **Suivi du temps** chaque seconde : fenêtre au premier plan → logiciel du catalogue, catégorie, projet actif ; dans le navigateur de WorkOS → temps par site. Pause automatique après **5 min** sans souris ni clavier (`inactiviteMinutes`) et quand l’écran est verrouillé. Écriture en base toutes les 15 s (`data/suivi.db`), export **CSV** (onglet Stats).
- **Onglet Stats** (inspiré de ta maquette « Tableau de performance ») : temps aujourd’hui / 7 jours / 30 jours, score Focus en anneau, série et record, niveau avec barre d’XP, « Ta journée » (frise de 6 h à minuit colorée par catégorie), « Ta semaine » (barres + ligne d’objectif), répartition par logiciel, catégorie, projet et site (barres animées), calendrier de chaleur sur 26 semaines façon GitHub, badges, historique des sessions.
- **Score Focus** (0 à 100 %) = temps dans les logiciels de création (et sur les sites autorisés du navigateur) ÷ temps de session, + 2 points par pomodoro terminé (bonus max 10). Vert à partir de 67 %, jaune de 34 à 66 %, rouge en dessous. Réglable dans `config/reglages.json` → `scoreFocus`.
- **XP et niveaux** : 1 XP par minute de création, 25 par pomodoro, 10 par tâche cochée, 200 par projet terminé, 50 par badge, + XP du défi. Niveaux avec titres (Apprenti, Bricoleur, Artisan, Créateur, Maître artisan, Virtuose, Grand maître, Légende), animation + son à chaque niveau.
- **Défi du jour** (accueil) : tiré parmi 6 modèles selon la date, et **adapté à tes habitudes** (ex. le défi « heures de création » vise 115 % de ta moyenne des 7 derniers jours, entre 30 min et 4 h). XP et confettis quand il est réussi.
- **Série** : jours d’affilée avec au moins 60 min de création (`serieSeuilMinutes`), + record.
- **23 badges** (Premier pas, Architecte irréel = 1 h sur Unreal, Bâtisseur d’îles = 1 h sur UEFN, Marathon = 10 pomodoros en un jour, Semaine en feu = série de 7 jours, Centurion = 100 h de création, Lève-tôt, Laser = 90 % de focus sur 2 h, Élève studieux = 5 h de tutos, Touche-à-tout…), débloqués avec animation et son.
- **Fin de session** : bouton « Terminer la session » → récap (durée, logiciels utilisés, pomodoros, score, XP, défi) + « Objectif atteint ? Oui / En partie / Non », enregistré dans l’historique.
- **Fin de journée** (23 h par défaut, `finDeJournee.heure`) : bilan (temps, score, XP, défi, série) et rappel doux d’aller dormir.
- Ton toujours bienveillant : jamais de reproche, l’app célèbre ce qui est fait.

## Phase 6 — Mot de passe et réglages

Fait :

- **Premier lancement** : WorkOS te demande de choisir ton mot de passe (6 caractères minimum), puis affiche **une seule fois** un code de secours (format `XXXX-XXXX-XXXX-XXXX`, sans lettres ambiguës) à noter sur papier. Je n’ai créé aucun mot de passe à ta place.
- Stockage : **hash bcrypt** (coût 12) du mot de passe et du code de secours dans la base ; jamais en clair.
- Demandé pour : quitter, ouvrir les réglages, modifier ou masquer des logiciels, ajouter un logiciel, modifier les sites autorisés et les outils de l’école, accès temporaire à un site. Un bon mot de passe ouvre une fenêtre de 3 minutes pour ces actions.
- **Anti-impulsion** : après le bon mot de passe, compte à rebours de 30 s (réglable) avec ton objectif du jour, et un gros bouton « Je reste ».
- **Après 5 erreurs** : délai d’attente de 30 s, qui double à chaque nouvelle erreur (max 30 min). Le code de secours est soumis au même délai (anti-devinette).
- **Mot de passe oublié** : lien dans la fenêtre du mot de passe → code de secours + nouveau mot de passe → un **nouveau** code de secours est affiché (l’ancien ne marche plus).
- **Onglet Réglages** (roue dentée) : prénom, démarrage, mini-barre, Pomodoro, sons, animations, thème clair/sombre/auto, mode nuit et filtre écran, bien-être, fin de journée, suivi (inactivité, seuil de série, bonus Focus), sites autorisés, adresses de l’école, sécurité (anti-impulsion, erreurs avant délai, changer le mot de passe), logiciels masqués, bouton « Ouvrir le dossier config ».

Tests automatiques réalisés (avec des données de test séparées) : création du mot de passe, blocage après 5 erreurs (même le bon mot de passe est refusé pendant le délai), action protégée refusée sans mot de passe, réinitialisation par code de secours, ancien code refusé, connexion avec le nouveau mot de passe.

## Phase 7 — Mode verrouillé (kiosque)

**Je n’ai rien activé.** Les scripts sont prêts ; c’est toi qui les lanceras en administrateur, après avoir lu le README.

Méthode choisie pour **Windows 10 Pro** : un compte Windows standard dédié « Creation » dont le **bureau (Shell) est remplacé** par WorkOS, réglé dans *sa* ruche de registre uniquement. Shell Launcher et Accès attribué de Microsoft demandent Windows Entreprise/Éducation, ou n’autorisent qu’une seule app : ils ne conviennent pas. La même méthode marche aussi sur Windows Famille.

Fichiers (dans `scripts/`, copiés dans `C:\Program Files\WorkOS\resources\scripts\` par l’installateur) :

- `installer-kiosque.ps1` : vérifie que tu es admin et que tu n’es **pas** sur le compte visé ; refuse un compte administrateur ; crée le compte standard « Creation » si besoin (tu choisis son mot de passe) ; **sauvegarde chaque valeur avant de la modifier** dans `C:\ProgramData\WorkOS\sauvegarde-kiosque.json` ; option `-Simulation` (montre tout, ne change rien) ; option `-ConnexionAuto`.
- `desinstaller-kiosque.ps1` : relit la sauvegarde et remet chaque valeur comme avant (ou la supprime si elle n’existait pas) ; option `-SupprimerCompte` ; marche aussi en mode sans échec.
- `lanceur-kiosque.ps1` : le « bureau » du compte Creation. Lance WorkOS avec `--kiosque`, le **relance s’il plante** (5 fois max en 2 min), et **ferme la session** quand tu quittes WorkOS avec le mot de passe : tu reviens à l’écran de connexion.
- `clavier-kiosque.ps1` : bloque la touche Windows (donc Win+R, Win+E…) et Ctrl+Échap. Alt+F4 est refusé par WorkOS lui-même. **Ctrl+Alt+Suppr ne peut pas être bloqué** (et c’est voulu : c’est ta sortie). Alt+Tab reste utilisable : les programmes non autorisés sont fermés de toute façon.

Dans l’app (module `src/main/kiosque.ts`), actif **seulement** avec `--kiosque` et jamais en `MODE_DEV` :

- Plein écran permanent (mode kiosque d’Electron), fenêtre impossible à fermer sans le mot de passe.
- **Surveillance des fenêtres** toutes les 3 s : un programme hors liste reçoit d’abord une demande de fermeture polie (il peut sauvegarder), puis est arrêté 5 s plus tard. Ça couvre aussi ce qui est lancé depuis un terminal ou VS Code. Jamais touchés : WorkOS, les logiciels du catalogue, les outils autorisés (`processusAutorises` dans `config/catalogue.json` : Epic Games Launcher, compilateurs, ShaderCompileWorker, Unity Hub, Creative Cloud…), les applis de musique, les composants de Windows (`C:\Windows\…`), les installateurs pendant une installation lancée depuis WorkOS. Fortnite n’est permis que si UEFN est ouvert (test d’îles).
- Mode **simulation** testé : sur ton PC, la surveillance garderait WorkOS et les composants Windows, et fermerait l’app Claude de bureau (elle n’est pas dans la liste ; ajoute `claude.exe` à `processusAutorises` si tu la veux).

Logiciels sans l’explorateur Windows : les fenêtres Ouvrir/Enregistrer font partie de chaque logiciel (elles marchent sans le bureau), le glisser-déposer entre logiciels aussi, Epic Games Launcher aussi. Un bouton « Afficher dans le dossier » ouvre une fenêtre de l’explorateur **sans** barre des tâches (l’explorateur n’est pas le bureau du compte) : elle est autorisée. **Ce point doit être vérifié par toi sur le compte Creation** (je ne peux pas me connecter à un autre compte Windows).

Les scripts ont été vérifiés par analyse de syntaxe PowerShell, **sans être exécutés**.

## Version 1.4 — vrai remplaçant de Windows, refonte façon iOS

| Ta demande | Ce qui a été fait |
| --- | --- |
| Touche Windows → barre WorkOS, pas le menu de Windows | **Menu Démarrer WorkOS** : touche Windows (seule) ou logo de la barre du bas. Recherche instantanée dans **toutes tes applis** (raccourcis de Windows + logiciels détectés), épinglées (clic droit → Épingler), fichiers récents, Verrouiller / Veille / Redémarrer / Éteindre. Win+E, Win+Tab, Win+D… restent normaux. Réglage « Touche Windows ». |
| Réglages de la barre : s'ouvrent dans WorkOS | **Centre de contrôle flottant**, par-dessus ton logiciel, juste au-dessus de la barre ; se ferme quand tu cliques ailleurs. |
| Les discussions me ramènent au menu | **Messages flottant** par-dessus tes applis (et les conversations épinglées s'y ouvrent directement). |
| Toutes les applis qui tournent dans la barre | La barre montre **toutes les fenêtres ouvertes** (ton propre programme en test aussi), avec leur icône ; les fenêtres d'une même appli sont **regroupées** (points sous l'icône, chaque clic passe à la suivante). |
| Barre verrouillée comme celle de Windows | Réglage **« Barre du bas verrouillée »** : toute la largeur, toujours visible, place réservée en bas de l'écran (les fenêtres agrandies s'arrêtent au-dessus). |
| Liquid glass refait (liquidGL) | Biseau sur 15 % du plus petit côté avec profil circulaire, léger grossissement au centre, franges de couleur, **reflet du bord qui suit ta souris**. Les petits menus (calendrier, clic droit, palette, étagère) ont maintenant le même verre. |
| Effet 3D au survol | **Inclinaison jusqu'à 5°** vers la souris, retour en 400 ms (réglages de liquidGL), et les icônes flottent un peu au-dessus de leur carte (parallaxe). |
| Accueil mal organisé, Pomodoro trop grand | **Accueil en widgets** : Pomodoro compact à côté de Musique et des Défis. **Personnaliser** : les widgets tremblent (comme sur iPhone), glisse-les pour les déplacer, taille S / M / L, retire-les, **+ Ajouter un widget** : horloge, notes rapides, échéances, citation du jour, lancement rapide, apprendre… |
| Sons plus premium | Pack **Kenney Interface Sounds (CC0)** : clics en verre, coche, succès, cloche… Réglages → Style des sons : Verre ou Synthèse. Tes propres sons (`sons/ui`) restent prioritaires. |
| Style iOS premium | Ombres en couches très diffuses, reflet de bord dynamique, thème sombre plus profond, titres plus marqués (recherche dans `RECHERCHE.md`). |

Processeur au repos : **0,0 %** (mesuré). Les menus Démarrer et Centre de contrôle sont préparés à l'avance (environ 1 Go de mémoire au total) pour s'ouvrir instantanément.

**Pas encore vérifié** : la touche Windows et la barre verrouillée ne s'activent que dans la version installée (jamais pendant mes tests, pour ne pas toucher à ton clavier ni à ton écran) : à essayer de ton côté.

**Correctifs 1.4.1 et 1.4.2** : **Réglages sans mot de passe** (ta demande) : il reste demandé seulement pour les sites autorisés, l’accès temporaire à un site bloqué, le changement de mot de passe, les deux réglages de sécurité (anti-impulsion, erreurs avant délai) et pour quitter WorkOS. Aussi : la touche Windows ouvrait encore le menu de Windows (le script qui l’intercepte n’était pas copié par l’installateur : corrigé). Centre de contrôle de la barre ouvert minuscule et bloqué : taille corrigée, et il se ferme dès qu’une autre fenêtre passe devant. Parallaxe plus visible (inclinaison jusqu’à 9°, les widgets de l’accueil s’inclinent aussi, leur contenu flotte au-dessus).

**Version 1.4.3** : **aperçus des fenêtres** au survol d’une icône de la barre (miniature en direct de chaque fenêtre, clic pour y aller, ✕ pour la fermer, comme Windows). **Widgets de la barre au choix** (Réglages → Widgets de la barre, ou clic droit sur la barre) : Pomodoro, **Musique** (titre en cours ; un clic ouvre le panneau Musique **par-dessus ton logiciel**), Horloge, Série, Processeur et mémoire, Volume (molette pour régler). Le **logo ramène à WorkOS** ; le menu Démarrer a son propre bouton (grille) et reste sur la touche Windows.

**Version 1.4.4** : vidéos et jeux en **plein écran passent au-dessus de la barre** (une fenêtre simplement agrandie n’est plus prise pour du plein écran). Parallaxe adoucie. Aperçus redessinés (carte aux couleurs du thème, sans cadre gris). **Éléments de la barre** à retirer au choix (objectif, menu Démarrer, IA, Messages, Centre de contrôle, conversations). **Moniteur du PC** (Réglages → Ouvrir le moniteur) : processeur et mémoire en courbes, disque, applis qui consomment le plus. Musique et Messages : une seule copie (fenêtre flottante), moins de mémoire.

**Version 1.4.5** : **écran de veille** (Réglages → Écran de veille) : après 5 min sans souris ni clavier (réglable), si aucune vidéo ni musique ne joue et qu’aucun logiciel n’est en plein écran, grande horloge sur une aurore animée façon « En veille » d’iPhone (date, morceau, série), ou écran noir avec une petite horloge qui se déplace ; le moindre geste le ferme, bouton « Essayer ». **Au début d’un Pomodoro** : ta musique, une ambiance (pluie, lofi…), un son de départ ou rien, demandé au premier Pomodoro (Réglages → Pomodoro pour changer). Bulle IA en bas à droite retirée (l’IA est dans la barre du bas et sur Ctrl+Maj+A). Le widget Processeur et mémoire de la barre ouvre le moniteur.

**Version 1.4.6** : **nouveau logo** « Deux vitres » (deux fenêtres de verre inclinées qui dessinent un W) sur un **fond bleu** ; la goutte violette disparaît. Barre du haut, barre du bas, menu Démarrer, icône de l’app et de l’installateur, animations d’ouverture et de fermeture, barres de progression et badge de niveau passent du dégradé bleu → violet au bleu de WorkOS.

**Correctif 1.4.7** : dans Réglages, les lignes avec beaucoup de boutons (« Écran de veille », « Navigateur ») écrasaient leur texte en une colonne d’un mot par ligne ; le texte garde maintenant sa largeur et les boutons passent dessous quand la place manque.

**Version 1.5.0** :
- **Sites analysés** : un site qui n’est pas dans ta liste est lu (nom, titre, description, gros titres). Une banque d’images, une documentation ou un cours passent ; le streaming, les jeux et les réseaux sociaux sont bloqués avec la raison. Dans le doute, WorkOS te demande « Travail ou Divertissement ? ». Bouton « C’est pour mon travail » si l’analyse s’est trompée, liste à corriger dans Réglages → Sites analysés. Marche aussi dans Chrome, Edge et Brave supervisés, où chaque vidéo YouTube est maintenant classée tuto ou divertissement.
- **App Internet** : une vraie fenêtre à part, avec sa place dans la barre WorkOS, la barre des tâches de Windows et le menu Démarrer. On peut l’ancrer d’un côté de l’écran (ou bouton « Côte à côte » : ton logiciel à gauche, Internet à droite). Bouton globe dans la barre, « Internet » dans le menu Démarrer (avec recherche web) et Ctrl+Alt+Espace pour passer d’Internet à ton logiciel et revenir.
- **Barre du bas** : les icônes gardent leur place ; une appli inutilisée depuis 10 min passe une seule fois tout au bout.
- **Quitter = arrière-plan** : WorkOS rend la barre des tâches, la touche Windows et ton fond d’écran, mais continue de compter le temps passé dans tes applis et sur les sites (adresse lue dans Chrome, Edge, Brave ou Firefox). Icône près de l’horloge pour le rouvrir ou le quitter complètement.
- **Stats → Temps d’écran** : création, distraction et le reste par jour, ce qui te distrait le plus, et « sur une vie » : ce que ton temps de distraction représente si tu gardes ce rythme (ton âge est demandé pour le calcul).
- Accueil : la ligne « Fixer un objectif / Terminer la session » sous le message d’accueil est retirée.

**Correctif 1.5.1** : les **Shorts YouTube** passaient sans vérification (dans Chrome supervisé, et quand on les ouvrait depuis YouTube dans WorkOS) : chaque Short est maintenant ouvert comme une vidéo normale, donc classé tuto ou divertissement. **Divertissement = YouTube bloqué 30 min**, aussi dans Chrome, Edge ou Brave supervisés (avant : seulement dans WorkOS, et 60 min à la 2e fois). L’onglet **Fichiers** est retiré de la barre du haut (tu as déjà l’Explorateur).

**Version 1.5.2** : Réglages → **À propos** : version de WorkOS, de Windows (ex. Windows 11 Pro, version 10.0.26300) et du moteur (Electron, Chromium).

**Version 1.5.3** : **mode nuit refait comme la veilleuse de Windows** : plus de carré orange transparent par-dessus l’écran ; la température de couleur de tous les écrans baisse (moins de lumière bleue), barre des tâches, barre WorkOS et logiciels compris, avec une transition douce. Intensité en kelvins dans Réglages, couleurs vraies dans Resolve, Photoshop, Lightroom, Substance et Nuke, couleurs normales remises à la fermeture (même après un plantage). **Plus d’aperçus vidéo au survol** : sur YouTube et les autres sites, une vidéo ne se lance plus quand la souris passe dessus (navigateur de WorkOS, app Internet et Chrome, Edge ou Brave supervisés).

**Correctif 1.5.4** : **plein écran YouTube dans Chrome** : la barre WorkOS s’efface enfin (Chrome garde l’état « agrandi » d’une fenêtre en plein écran, ce qui trompait WorkOS ; il reconnaît maintenant le vrai plein écran de Chrome, Edge et Brave). **Vidéo de divertissement** : plus de blocage immédiat ; la vidéo se met en pause, l’écran pulse en rouge avec un son, et tu as **15 s** pour revenir ; si tu restes, YouTube est bloqué 30 min (WorkOS et navigateur supervisé). **Mode nuit** : il s’applique aussi dans Photoshop et les autres logiciels (comme la veilleuse de Windows) ; garder les vraies couleurs dans les logiciels d’étalonnage devient une option dans Réglages.

**Version 1.5.5** : **les IA dans les catégories**, dans une rangée « Avec l’IA » sous les logiciels : Claude Code, Cursor, Windsurf, GitHub Copilot et ChatGPT en dev ; Gemini, Midjourney, Adobe Firefly, Leonardo, Ideogram et Krea en graphisme, photo ou dessin ; Runway, Sora, Google Flow (Veo), Kling, Pika et Luma en vidéo ; Suno, Udio et ElevenLabs en audio ; Meshy, Tripo et Luma en 3D ; Claude, Perplexity et NotebookLM en références. Les outils en ligne sont toujours disponibles (ils s’ouvrent dans ton navigateur) et leurs sites sont reconnus comme du travail.

**Version 1.5.6** : **vinyle** dans le widget Musique de la barre : il tourne quand la musique joue et s’améliore avec ton temps d’écoute total (gardé d’une session à l’autre) : noir, étiquette colorée (2 h), translucide (10 h), or (30 h), holographique animé (75 h), puis **en feu** avec des flammes animées (150 h). Le survol montre le niveau et le prochain palier ; une notification annonce chaque nouveau niveau. **Trophées de musique** : Première face (1 h), Étiquette colorée (2 h), Vinyle translucide (10 h), Disque d’or (30 h), Holographique (75 h), Disque en feu (150 h, légendaire).

**Correctif 1.5.7** : **la musique ne se coupe plus** : YouTube et YouTube Music mettaient la lecture en pause au bout d’un moment (« Vidéo en pause. Continuer à regarder ? ») quand la musique jouait dans un panneau caché ; WorkOS garde la page active et répond Oui à cette question seulement (panneau Musique, navigateur de WorkOS, app Internet et Chrome supervisé). Au démarrage d’un Pomodoro avec ta musique, WorkOS revérifie si elle joue déjà avant d’appuyer sur lecture (avant, il pouvait la mettre en pause juste après son lancement).

**Correctif 1.5.8** : **Spotify (et la musique du panneau de la barre) ne se coupe plus quand tu passes dans un logiciel** comme Photoshop : le panneau Musique se cache, et Chromium ralentissait la page cachée au point que le lecteur s’arrêtait faute de données. Le panneau Musique et Messages ne sont plus ralentis en arrière-plan.

**Correctif 1.5.9** : **Spotify dans le panneau Musique : plus de morceaux qui défilent tout seuls ni de son coupé.** La cause : le blocage des aperçus vidéo au survol (1.5.3) agissait aussi sur le lecteur de Spotify web, qui utilise une vidéo muette cachée ; quand la souris passait sur le panneau, sa lecture était bloquée, Spotify sautait au morceau suivant en boucle puis s’arrêtait. Ce blocage ne touche plus les sites de musique (Spotify, YouTube Music, Deezer, SoundCloud, Apple Music, Tidal…) et seulement les vraies vignettes vidéo visibles à l’écran.

**Correctif 1.5.10** : **Spotify qui se coupe en passant dans Photoshop et saute des morceaux** : Spotify choisissait PlayReady (protection de Microsoft) au lieu de Widevine ; PlayReady décode avec la carte graphique, lié à la fenêtre, et s’arrêtait quand le panneau Musique se cachait (ses erreurs faisaient aussi sauter les morceaux). PlayReady est maintenant caché aux sites, qui utilisent Widevine. Nouveau **journal de la musique** (`%APPDATA%\WorkOS\data\musique.log`) : lecture, pauses, erreurs, morceaux, panneau ouvert ou caché, touches média et logiciel au premier plan, pour diagnostiquer une coupure.

**Version 1.6.0 — Cartes à collectionner Élan** :

- **1 heure de création = 1 booster de 5 cartes.** Le premier booster est offert, avec une Légendaire garantie. Les heures faites avant cette version ne comptent pas (sinon des dizaines de boosters d’un coup).
- **142 cartes, chacune avec son propre dessin et sa citation** : 8 séries de 15 (Aube, Sommets, Océan, Cosmos, Forêt, Atelier, Esprits sauvages, Mythes), 2 Couronnes, et la **série Éclat** : 20 cartes Rares ou mieux, plus brillantes (cadre argent prismatique, holographique et paillettes), qu’on ne trouve que dans les **boosters brillants** (1 booster sur 25, tout en or).
- **Dans la barre du bas** : de la poussière d’étoile scintille et le haut du booster dépasse d’une petite poche. Au survol il monte un peu, au clic il s’envole au centre de l’écran, par-dessus tout (même Photoshop), et l’écran s’assombrit.
- **Déballage en 3D** : vrai sachet en aluminium froissé avec reflets de studio, bande qu’on déchire en glissant (la lumière fuit par la fente, de la couleur de la meilleure carte), cartes épaisses lancées sur le côté avec de la physique, la plus rare en dernier, face cachée, qui se retourne avec onde de choc, étincelles et rayons. Espace pour avancer, « Tout révéler » pour aller vite.
- **Taux** : cartes 1 à 3 presque toujours Communes, 4e et 5e plus généreuses ; garantie d’une Légendaire après 15 boosters sans ; les doubles donnent des **éclats d’étoile** pour fabriquer une carte manquante.
- **Collection dans Stats** : progression par série, éclats, garantie, classeur des 142 cartes (filtres, cartes manquantes numérotées, agrandissement). 8 nouveaux trophées.
- **Économie de mémoire, processeur et carte graphique** : la fenêtre de déballage et le petit booster de la barre n’existent que quand il le faut, puis sont détruits ; le moteur 3D n’est chargé que pendant le déballage et tout est libéré à la fin ; textures de taille modérée, pas d’ombres, rendu ralenti au repos ; dans la collection, les cartes hors de l’écran ne sont pas dessinées et leurs animations sont en pause.

**Correctif 1.6.1** : **Chrome lancé depuis le menu Démarrer de WorkOS (touche Windows) n’avait pas les restrictions** : le menu ouvrait le raccourci de Windows, donc ton Chrome habituel, sans le profil « WorkOS » que WorkOS surveille. Maintenant Chrome, Edge, Brave, Firefox, Opera, Vivaldi et les applis web installées depuis eux ouvrent toujours le navigateur supervisé (Chrome au profil « WorkOS », ou l’app Internet si aucun navigateur n’est choisi) ; s’il est déjà ouvert, sa fenêtre revient devant. Le bouton globe et Ctrl+Alt+Espace ne ramènent plus un Chrome ordinaire déjà ouvert : WorkOS reconnaît son Chrome à son processus.

**Correctif 1.6.2** : **tous les navigateurs ouverts hors de WorkOS gardent les restrictions**. Ton Chrome habituel (lien cliqué dans Discord ou VS Code, raccourci du bureau), Firefox, Edge, Brave, Opera, Vivaldi, Arc, Tor, Yandex, Waterfox, LibreWolf, Zen et une trentaine d’autres : dès qu’une de leurs fenêtres passe au premier plan, WorkOS lit son adresse, la ferme et rouvre la page dans son navigateur supervisé (ou l’app Internet). Le navigateur de WorkOS est reconnu à son profil « WorkOS » et n’est jamais fermé. Rien ne se passe quand WorkOS est en arrière-plan ou en mode verrouillé (qui ferme déjà les navigateurs). Se désactive dans Réglages → « Autres navigateurs rouverts dans WorkOS ». La liste complète des navigateurs sert aussi au menu Démarrer, au bouton globe et au temps par site.

**Correctif 1.6.3** : **Spotify qui saute 5 morceaux puis joue sans son** : le journal de la musique montrait l’appli Spotify de Windows (lancée au démarrage, cachée près de l’horloge) en lecture en même temps que le panneau Musique. Ce sont deux « appareils » du même compte qui se disputent la lecture (Spotify Connect) : morceaux sautés, puis le son part vers l’appli et le panneau joue en silence. Maintenant, quand le panneau Musique joue Spotify, WorkOS ferme l’appli Spotify (noté dans le journal, avec un avis la première fois).

**Version 1.7.0 — Stats, Réglages et menu Démarrer repensés** :

- **Stats plus courtes et personnalisables** : « Personnaliser » (comme l’accueil) pour retirer, réordonner ou ajouter des blocs. Trophées, cartes Élan, jardin, GitHub et historique deviennent des tuiles animées qui s’ouvrent en grand d’un clic.
- **Stats sur l’accueil** : nouveaux widgets Temps d’écran, Stats du jour, Trophées et Cartes Élan (« Personnaliser » → « Ajouter un widget »).
- **Réglages rangés comme Windows** : catégories à gauche (Système, Bluetooth et appareils, Réseau et Internet, Personnalisation, Applis, Concentration, Sécurité) et une recherche. Bluetooth, Wi-Fi, mode avion, volume, luminosité (portables) et mode sombre de Windows se règlent dans WorkOS ; chaque autre réglage de Windows s’ouvre d’un clic à la bonne page.
- **Centre de contrôle** : s’ouvre à gauche, au-dessus du bouton, en montant de la barre ; ronds comme sur iPhone (Bluetooth, Wi-Fi, mode avion, Windows sombre, capture, projeter, clavier, paramètres ; clic droit = page de Windows).
- **Barre du bas** : cliquer sur l’icône de l’appli déjà devant la réduit, comme dans Windows.
- **Menu Démarrer** : toutes les applis du PC, y compris celles du Microsoft Store. Les applis de distraction (jeux, Steam, Netflix, TikTok…) portent une pastille rouge ; clic droit pour changer leur classement.
- **Anti-procrastination** : une appli de distraction passe devant → alerte plein écran 10 s ; « Je retourne travailler » la ferme sans perte, sinon WorkOS la ferme et retire 50 XP (animation). Jamais pour les outils de création (Unreal, UEFN, Epic Games Launcher…) ni la messagerie. Réglages → Concentration.
- **Chaque navigateur surveillé** : Edge ouvre Edge, Brave ouvre Brave, Opera, Opera GX, Vivaldi, Chromium et Yandex aussi, chacun avec son profil « WorkOS » et les mêmes restrictions que Chrome.
- **YouTube** : la musique (catégorie Musique, playlists, lofi, mix…) n’est plus bloquée ; l’alerte dit « C’est de la distraction, tu reviens ? ».
- **Cartes Élan** : un booster toutes les 30 minutes de création (au lieu d’une heure), sans booster en trop au passage.
- **Mode nuit** : désactivé à la main, il ne se rallume plus tout seul (en ouvrant Photoshop par exemple) avant le prochain changement automatique.

**Correctif 1.7.1** : **Spotify saute tous les morceaux puis joue sans son : vraie cause trouvée**. Spotify exige une app « signée VMP » (certification Widevine) : WorkOS ne l’était pas, donc le serveur de Spotify refusait la licence de chaque morceau. WorkOS est maintenant signé par le service gratuit de castLabs (EVS) à chaque `npm run dist` (scripts/signer-vmp.cjs ; compte créé une fois avec `python -m castlabs_evs.account signup`, le build s’arrête si la signature manque). Le journal de la musique note aussi la réponse du serveur de licences (« licence DRM : HTTP … »).

**Correctif 1.7.2** : **la signature VMP de la 1.7.1 était cassée** (journal : « licence DRM : HTTP 403 » pour chaque morceau). electron-builder modifiait WorkOS.exe (icône, version) après la signature. Elle est maintenant faite à l’étape « afterSign », la dernière avant l’installateur : vérifiée valide dans le paquet final.

**Correctif 1.7.3** :

- **Chrome de WorkOS : comptes et mots de passe**. Son profil « WorkOS » était vide. Copier ton profil habituel ne marche pas (Chrome chiffre cookies et mots de passe avec une clé liée à ce profil : testé, 0 cookie lisible). WorkOS propose donc, à l’ouverture, de connecter ce Chrome à ton compte Google (page de synchronisation ouverte toute seule, au plus une fois par jour) : tes mots de passe enregistrés reviennent, et ce que tu enregistres ensuite y reste. Bouton « Me connecter » dans Réglages → Réseau et Internet → Navigateur (Edge : compte Microsoft, Brave : sa synchronisation).
- **Menu Démarrer** : la barre de recherche n’est plus sélectionnée toute seule à l’ouverture ; taper au clavier écrit dedans, comme dans Windows.

**Version 1.7.4** : **glisser un fichier sur une appli de la barre la fait passer devant**, comme dans Windows. Exemple : une image depuis Chrome, tu la glisses sur l’icône de Photoshop, tu attends une demi-seconde, Photoshop passe au premier plan et tu déposes l’image dans ton projet.

**Version 1.7.5 — barre du bas comme celle de Windows** :

- **Applis épinglées** : elles restent dans la barre même fermées, en premier. Clic : fermée → elle se lance ; ouverte → elle passe devant, ou se réduit si elle y est déjà. Maj + clic ou clic du milieu : nouvelle fenêtre. Clic droit : menu de Windows (ouvrir, épingler / désépingler, fermer la fenêtre). On épingle depuis le clic droit d’une appli ouverte dans la barre ou depuis le menu Démarrer (« Épingler à la barre des tâches »).
- **Changer l’ordre** : glisser une icône de la barre sur une autre (les épinglées entre elles, les autres entre elles).
- **Menu Démarrer** : la recherche est active dès l’ouverture (touche Windows puis taper le nom de l’appli), sans le cadre rectangulaire : la pastille s’éclaire doucement.

**Correctif 1.7.6** : **le centre de contrôle et le menu Démarrer s’ouvrent sans à-coup**. D’après ta vidéo, à chaque ouverture l’ancien contenu s’effaçait, un rectangle gris vide restait ~0,2 s, puis le contenu réapparaissait. Le contenu n’est plus reconstruit : il est là dès la première image et glisse juste un peu vers le haut (l’état Bluetooth, les applis en arrière-plan… sont relus à chaque ouverture).

**Correctif 1.7.7** : **déplacer les icônes de la barre est fluide**. Le glisser de Windows (icône fantôme, curseur interdit, saut au lâcher) est remplacé par un glisser maison : l’icône suit la souris, les autres s’écartent en douceur et elle glisse dans sa place au lâcher. **La touche Windows donne le clavier au menu Démarrer** même quand tu étais dans un champ de texte (recherche de l’Explorateur…) : Windows lui refusait le premier plan sans qu’Electron le voie ; WorkOS vérifie maintenant la vraie fenêtre au premier plan et la force, puis réactive la recherche. **Forcer la fermeture d’un logiciel bloqué** : au survol d’une icône, l’aperçu a un bouton « Forcer la fermeture » (aussi dans le clic droit) qui arrête le processus, comme « Fin de tâche » — jamais pour WorkOS, l’Explorateur ni Windows.

**Correctif 1.7.8** : **la barre verrouillée s’efface devant une vidéo en plein écran** (LinkedIn, YouTube, jeu…). WorkOS voyait bien le plein écran, mais la barre verrouillée n’avait nulle part où se cacher : elle restait par-dessus les boutons du lecteur (impossible de quitter le plein écran). Elle descend maintenant sous l’écran et revient dès que tu quittes le plein écran.

**Correctif 1.7.9** : **une appli figée ne bloque plus WorkOS**. WorkOS demande la liste des fenêtres, la musique en cours… à un petit programme d’aide, une demande à la fois : une appli « Ne répond pas » (Discord ce jour-là) pouvait le bloquer, et la barre affichait « Aucun logiciel ouvert », la musique ne répondait plus. Il est maintenant relancé tout seul après 15 s sans réponse. **UEFN se lance par le lanceur Epic** (comme ton raccourci du bureau) : lancé directement, il n’avait pas ta connexion Epic et restait bloqué au démarrage, sans fenêtre. **Unreal Engine s’ouvre dans la version que tu as utilisée en dernier** (la 5.6) au lieu de la plus récente installée. **« Claude » dans le menu Démarrer ouvre l’appli Claude** au lieu du site claude.ai.

## Version 1.3 — fluidité du travail, Windows en arrière-plan

| Ta demande | Ce qui a été fait |
| --- | --- |
| Série et stats perdues en changeant de version | Rien n'était perdu : tes données sont gardées d'une version à l'autre. La série ne compte un jour qu'après **60 min de création** : la pastille dit maintenant « Série · encore X min ». **Copie de sécurité automatique** de tes données avant chaque nouvelle version (`data\sauvegardes`, les 5 dernières). |
| « Ouverture de Calculatrice… » alors qu'elle est déjà ouverte | Les applis « modernes » de Windows (Calculatrice, Paramètres, Outil Capture) sont reconnues. Une appli **déjà ouverte est ramenée devant tout de suite** (comme le dock du Mac), sans en lancer une deuxième. |
| Pages bloquées (devoir du prof sur Omnivox, connexion pendant une installation, choix du compte Google) | **Liens de confiance** : un lien suivi depuis un site autorisé est permis 2 h. Les sites de distraction (réseaux sociaux, streaming…) restent bloqués. Journal des pages bloquées dans `data\navigation.log`. |
| Applis de musique coupées | Panneau plus large et page **zoomée pour tenir** (Spotify montre sa mise en page complète). |
| Fermer Musique en cliquant Accueil ou un autre bouton | Fait (onglets, logo, Navigateur). |
| Choisir les applis de musique et de messages | À la **première ouverture**, WorkOS demande lesquelles montrer (Snap caché si tu ne l'utilises pas). Bouton ⚙ du panneau ou Réglages → « Applis de musique et de messages ». |
| Ouvrir une conversation rapidement | **★ Épingler** dans Messages : la conversation apparaît en pastille dans Messages **et dans la barre du bas**, un clic l'ouvre. |
| Chat IA dans la barre du bas, au-dessus des applis + réglages | Barre du bas : **IA** (fenêtre flottante qui reste au-dessus de Photoshop, etc.), **Messages**, **Réglages** (centre de contrôle). |
| Vidéo qui joue en fond | **Vidéo flottante** : quand tu passes dans un logiciel, le tuto en cours sort en petite fenêtre au-dessus de tes applis ; il revient quand tu reviens dans WorkOS. |
| Calendrier gris de Windows | Calendrier WorkOS (verre, Aujourd'hui / Demain / Effacer). |
| Clic sur une catégorie | La page défile pour montrer ses logiciels **au centre de l'écran**. |
| Succès caché du logo | Trophée **légendaire secret** (20 clics de suite sur le logo). |
| Fond d'écran visible avec Win+Tab | Pendant que WorkOS tourne, ton fond d'écran Windows est remplacé par celui de WorkOS, et **remis à la fermeture** (même après un plantage). Réglage « Fond d'écran WorkOS ». |
| Applis en arrière-plan (Steam, Discord, Epic, Teams, iCloud…) | Centre de contrôle → **Applis en arrière-plan** : mémoire prise par chacune, **Fermer** d'un clic, case **auto** pour les fermer au démarrage de WorkOS. Rien n'est fermé sans ton choix. Lien vers les applis qui démarrent avec Windows. |
| Télécharger des sons pour un projet, pas fluide | **Étagère des téléchargements** (bas à droite) : écouter un son, **le glisser directement dans ton logiciel**, ou **« Ranger » dans le projet** (dossier `Sons`, `Images` ou `Ressources` du projet). Tutos → **Sons, images et textures gratuits** (Freesound, Pixabay, Mixkit, ZapSplat, BBC, Uppbeat, Poly Haven, ambientCG, Unsplash, Pexels), autorisés. |
| Le site oublie mes identifiants / Chrome comme appli | Réglages → **Navigateur** : Intégré, **Chrome, Edge ou Brave** avec un profil « WorkOS » (mots de passe gardés, synchronisation Google possible), **surveillé par WorkOS** : une page non autorisée est remplacée par « Site bloqué ». Testé : docs.blender.org reste ouvert, reddit.com est bloqué. |
| Garder la motivation (rétention) | **Gel de série** (comme Duolingo) : chaque série de 7 jours en rapporte un (2 au plus), utilisé tout seul si tu rates un jour. **Rappel à 19 h** s'il te manque du temps pour valider ta journée. |

Bugs trouvés et corrigés en route : boucle infinie de l'affichage (sélecteurs qui créaient un objet neuf), double Calculatrice, défilement des catégories, centre de contrôle trop haut sur petit écran.

Processeur au repos : toujours **0,0 %**.

## Version 1.2 — recherche, alternative à Windows, optimisation

J’ai étudié les apps proches (shells Windows, lanceurs, bloqueurs de distractions, apps de focus) : ce qui plaît et ce qui énerve leurs utilisateurs est résumé dans `RECHERCHE.md`, avec les sources.

| Demande ou leçon | Ce qui a été fait |
| --- | --- |
| « Je vois mon bureau en attendant que l’app se lance » | WorkOS **reste affiché** pendant le chargement, avec un écran « Ouverture de Photoshop… ». Il ne passe derrière qu’au moment où la fenêtre du logiciel est prête, et suit l’écran de démarrage → fenêtre principale (Unreal, Adobe). Le bureau n’apparaît plus jamais. |
| Explorateur de fichiers manquant | Nouvel onglet **Fichiers** : accès rapide (Bureau, Documents, Téléchargements, tes dossiers Unreal / UEFN…), disques avec espace libre, fil d’Ariane, recherche, grille avec miniatures ou liste, clic droit (ouvrir, renommer, copier, couper, coller, corbeille, ouvrir dans l’Explorateur), raccourcis (Entrée, Suppr, F2, Retour, Ctrl+C/X/V), **glisser un fichier vers un logiciel**. Un fichier de projet (.blend, .uproject, .psd…) s’ouvre dans le bon logiciel. L’**Explorateur Windows**, la Calculatrice, l’Outil Capture, le Bloc-notes et les Paramètres sont aussi dans la nouvelle catégorie **Système**. |
| Barre du haut « moche », verre qui ne marche pas, logo | Mini-barre flottante **supprimée**. Ses fonctions (minuteur, musique, retour à l’accueil) sont dans la **barre WorkOS du bas**, maintenant en **vrai verre acrylique de Windows 11** (floute réellement ce qu’il y a derrière, même par-dessus Photoshop). Nouvelle barre du haut dans WorkOS : onglets segmentés, Musique / Messages / Navigateur, capsule d’état (réseau, son, batterie, heure). **Nouveau logo** : une goutte sur un dégradé bleu → violet → rose. |
| Les shells perdent le son, le Wi-Fi, l’alimentation | **Centre de contrôle** (clic sur l’heure) : réseau, mode nuit, sons, volume réel de Windows et muet, thèmes, Verrouiller / Veille / Redémarrer / Éteindre (avec confirmation), Quitter WorkOS. |
| Flow Launcher, PowerToys Run | **Palette** : Ctrl+K (ou Alt+Espace) → tape « pho » + Entrée pour Photoshop. Cherche aussi les projets, les onglets, les actions, les sites de formation, et lance une recherche dans Fichiers ou dans les tutos. |
| Cold Turkey (verrou qu’on ne peut pas annuler) | Case « **Verrouiller WorkOS pendant X** » quand tu fixes ton objectif : impossible de quitter avant la fin, sauf avec le code de secours. |
| Forest | Une **plante** pousse pendant le Pomodoro et fane si tu te distrais plus d’une minute. Stats → **Ton jardin** : une plante par pomodoro sans distraction. |
| Opal, Freedom (abonnements, processeur) | Tout reste gratuit et local. **Optimisation** (ci-dessous). |

**Performances**, mesurées sur ton PC (16 cœurs) :

| | Avant | Après |
| --- | --- | --- |
| WorkOS au repos (aucun geste) | 11,1 % du processeur | **0,0 %** |
| WorkOS pendant que tu bouges la souris | ~11 % | **1,1 %** |

La cause : les taches de couleur du fond bougeaient en continu, et chaque panneau en verre posé dessus était recalculé 60 fois par seconde. Maintenant le fond avance par petits pas (invisible sous le flou) et s’arrête après 12 s sans souris ni clavier. Aussi : animations en pause quand un logiciel est devant, mesure de fluidité seulement 2 s toutes les 20 s, verre liquide réservé aux grands panneaux, barre du bas qui n’envoie des données que quand quelque chose change.

Corrigé aussi : cadre visible sur les bords des fenêtres en verre (taille de la déformation calculée pendant l’animation d’ouverture), fausses barres de défilement sur les panneaux, Centre de contrôle et fenêtres trop transparents.

**Finition façon Apple** (ta demande : « plus de satisfaction, comme un produit Apple »). Recherche dans `RECHERCHE.md` (guides d’Apple, Raycast, Linear, guides d’interaction) :

- Boutons qui s’enfoncent dès l’appui et rebondissent ; pages qui arrivent du côté de l’onglet choisi.
- Compteurs qui roulent jusqu’à leur valeur, anneaux qui se remplissent, notifications en capsule avec icône.
- Cocher une tâche : instantané, la coche se dessine et un trait glisse sur le texte.
- Infobulles en verre à la place des bulles grises de Windows, barres de défilement fines façon macOS, champ « Échéance » propre.
- **Coup d’œil** (comme Quick Look sur Mac) : barre d’espace sur un fichier dans Fichiers → aperçu en grand, flèches pour le suivant.
- **Activité en direct** : pendant un Pomodoro, le temps restant s’affiche dans la capsule en haut à droite.
- Squelettes de chargement dans Fichiers ; Échap ferme d’abord la fenêtre ouverte ; « Réduire les animations » de Windows respecté.
- Processeur après la finition : 0,1 % au repos, 1,0 % en activité (inchangé).

Installateur : `dist\WorkOS-Installation-1.7.9.exe` (installe par-dessus, tes données sont gardées).

**Correctif 1.2.1** : fermer la fenêtre de WorkOS (X, Alt+F4) laissait la barre WorkOS seule à l’écran, le logo ne répondait plus et la barre des tâches Windows restait cachée. Maintenant, fermer la fenêtre passe par « Tu veux vraiment quitter ? » (mot de passe, verrou de session), et si la fenêtre disparaît quand même, WorkOS se ferme proprement et remet la barre des tâches. Plus de barre de titre dans la version installée, retour automatique en plein écran, et l’affichage se recharge s’il plante. Arrêter ou déconnecter Windows n’est jamais bloqué.

**Correctif 1.2.2** :

- **Ancienne barre du haut supprimée pour de bon** : elle revenait parce que ton réglage personnel (enregistré dans WorkOS) la gardait allumée. Elle n’existe plus dans le code ni dans les Réglages. Tout est dans la barre du bas : logo (retour à WorkOS), **ton objectif**, apps ouvertes, minuteur, musique.
- **Connexion Google** : Google refuse tout navigateur qui se fait passer pour un autre ; l’ancien déguisement en Firefox était justement rejeté. Sur les pages de connexion Google, WorkOS se présente maintenant honnêtement (Chromium + Electron), la méthode mesurée comme fonctionnelle par d’autres apps du même genre ([Orca](https://github.com/stablyai/orca/pull/36519), [Freedom](https://github.com/solardev-xyz/freedom-browser/issues/1326)). **À essayer avec ton compte** : je ne peux pas me connecter à ta place.

## Version 1.1 — tes modifications du 8 décembre

| Demande | Ce qui a été fait |
| --- | --- |
| Barre des tâches Windows toujours visible | WorkOS la **cache** pendant qu’il tourne (et la remet exactement comme avant à la fermeture, même après un plantage). Elle est remplacée par la **barre WorkOS** : seulement les logiciels **ouverts en ce moment**, cachée sous le bord de l’écran, elle ne glisse vers le haut que quand ta souris touche le bas. Pas d’app ouverte = pas de barre. Bouton X au survol pour fermer une app. Réglage : « Cacher la barre des tâches Windows ». |
| L’app ouverte ne passe pas devant WorkOS | Quand tu lances un logiciel (ou un projet), WorkOS attend sa fenêtre, la met **devant** et se réduit. Retour par la barre WorkOS, la mini-barre ou Ctrl+Maj+Espace. |
| X dans « Ouverts en ce moment » | Fait (le logiciel peut te demander d’enregistrer). |
| Verre plus liquide | Vrai effet de **lentille** : chaque panneau déforme ce qui est derrière lui sur ses bords (carte de déplacement SVG, léger arc-en-ciel comme du vrai verre), flou réduit, liseré lumineux. Fines lignes ondulées en fond pour qu’on voie la déformation. |
| Thèmes de couleur | 9 thèmes (Verre liquide, Aurore, Océan, Forêt, Coucher de soleil, Sakura, Minuit, Néon, Graphite) : bouton palette en haut, sans mot de passe. |
| Connexion Google refusée | Sur les pages de connexion Google, WorkOS se présente comme Firefox (de façon cohérente) : la page de connexion s’affiche normalement. **À réessayer de ton côté** (je ne peux pas tester avec ton compte). Les fenêtres de connexion gardent la même session. |
| Musique intégrée comme les IA | Panneau **Musique** (bouton note en haut ou les logos de la carte Musique) : Spotify, Apple Music, YouTube Music, Deezer, SoundCloud, Tidal, Amazon Music dans WorkOS. Electron remplacé par la version **castLabs avec Widevine** : la protection anti-copie fonctionne (testé : « Widevine OK » dans Spotify). La musique continue quand le panneau est fermé. |
| Apps de communication sans Reels | Panneau **Messages** (bouton bulle en haut) : Instagram (**messages seulement** : accueil, Reels, Explorer bloqués et renvoyés vers les messages, testé), Snapchat (chat web, sans Spotlight), WhatsApp, Messenger, Discord, Telegram. Ces sites ne s’ouvrent que dans ce panneau, jamais dans le navigateur. Liste : `config/messages.json`. |
| Logos manquants | 132 logos en couleur : collections libres Iconify (skill-icons MIT, logos CC0, vscode-icons MIT) et, pour le reste, l’icône du **site officiel** de chaque logiciel. Grisés si le logiciel n’est pas installé. |
| Sites de formation dans Tutos | 15 sites : Udemy, The Gnomon Workshop, Domestika, Skillshare, Coursera, Unreal (apprendre), Unity Learn, Blender Studio, FlippedNormals, CG Cookie, School of Motion, ArtStation Learning, CGMA, Wingfox, Khan Academy. Autorisés automatiquement dans le navigateur. |
| Trophées avec rareté | **52 trophées** : Communs, Rares (bleu), Épiques (violet, reflet), **Légendaires (arc-en-ciel animé qui brille)**. 5 trophées **secrets** : « ??? » tant que tu ne les as pas — leur condition n’est jamais affichée. Barre de progression sur les autres. XP selon la rareté (50 / 120 / 300 / 800). |
| Défis selon tes projets | Jusqu’à 3 défis par jour : 1 général + 2 tirés de tes projets (cocher 2 tâches d’un projet, avancer une tâche dont l’échéance approche, terminer une section presque finie, 45 min sur un projet, planifier 3 nouvelles tâches). |
| Animation de fermeture | En quittant : l’écran se givre, les lettres WorkOS se dé-tracent, « À bientôt, Nathan », son descendant, fondu. |
| Commits GitHub dans Stats | Section **GitHub** (avec le logo) : calendrier de contributions, total sur un an, derniers commits. Entre ton nom d’utilisateur dans la section ; un jeton optionnel (chiffré par Windows) ajoute tes dépôts privés. |

Autres améliorations :

- La version de développement et les tests ont maintenant leur propre profil : ils ne gênent plus jamais ta version installée.
- Mise à jour de la configuration : les fichiers de `%APPDATA%\WorkOS\config` que tu n’as pas modifiés sont remplacés par la nouvelle version ; ceux que tu as modifiés sont gardés et reçoivent seulement les nouveaux réglages.

Installateur : `dist\WorkOS-Installation-1.1.0.exe` (installe par-dessus la 1.0, tes données sont gardées).

## Phase 8 — Finitions

- **Installateur** `dist\WorkOS-Installation-1.0.0.exe` (electron-builder, NSIS) : installation pour tous les utilisateurs dans `C:\Program Files\WorkOS` (nécessaire pour le compte Creation), raccourcis bureau et menu Démarrer, en français. Icône générée à partir du logo (`build/icon.png`). Les fichiers de config, sons et scripts sont copiés dans `resources\`, et la config modifiable dans `%APPDATA%\WorkOS\config` au premier lancement.
- **README** en français : installation, utilisation, raccourcis, barre des tâches, modifier les listes, mode verrouillé pas à pas, **chaque modification du registre** dans un tableau, tests des sorties, « Je suis bloqué, que faire ? » (mode sans échec compris).
- **Performances** : React, Framer Motion et la police sont regroupés dans l’interface (l’installateur n’embarque que SQLite et bcrypt), écriture en base groupée toutes les 15 s, un seul script PowerShell permanent pour les fenêtres (pas un nouveau processus par seconde), effets de verre allégés automatiquement si l’affichage descend sous 40 images/s (ex. Unreal qui compile), fond animé et animations désactivables.

## Bugs connus et limites

- **Non testé sur le compte Creation** : je ne peux pas me connecter à un autre compte Windows. Les tests des sorties (README, section 6) sont à faire par toi.
- **Connexion Google** dans les fenêtres intégrées : méthode changée en 1.2.2 (identité honnête). Si Google refuse encore, connecte-toi à l’IA avec ton adresse courriel plutôt qu’avec le bouton Google, ou dis-le-moi.
- **Widevine dans l’app installée** : fonctionne en développement ; si un service refuse de lire dans l’app installée, voir « En attente de ta permission » (signature castLabs gratuite).
- **App non signée** : avertissement SmartScreen au premier lancement de l’installateur (normal sans certificat payant).
- Le mot de passe de la connexion automatique (option `-ConnexionAuto`) est stocké en clair par Windows : préfère l’outil Autologon de Sysinternals.
- Les projets récents Photoshop détectés via les fichiers récents de Windows peuvent inclure de simples images .psd : réponds « Non » et ils ne reviendront plus.
