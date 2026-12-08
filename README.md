# WorkOS

WorkOS est ton espace de création pour Windows : un lanceur en verre liquide qui ne te donne accès qu’à tes logiciels de création, de cours et de musique, avec Pomodoro, sons d’ambiance, suivi du temps, projets, YouTube « tutos seulement » et assistant IA. En mode verrouillé, il remplace complètement le bureau Windows d’un compte dédié.

Tout reste sur ton PC : aucune donnée n’est envoyée sur Internet.

---

## 1. Installer WorkOS

1. Double-clique sur `dist\WorkOS-Installation-1.1.0.exe` (une version plus récente s’installe par-dessus l’ancienne, tes données sont gardées).
2. Windows affiche peut-être « Windows a protégé votre ordinateur » (l’app n’est pas signée par un éditeur payant) : clique **Informations complémentaires → Exécuter quand même**.
3. Accepte l’installation « pour tous les utilisateurs » (nécessaire pour le compte « Creation » du mode verrouillé). WorkOS s’installe dans `C:\Program Files\WorkOS`.
4. Lance WorkOS depuis le raccourci du bureau.

### Lancer la version de développement (sans installer)

```powershell
cd C:\Users\Natha\Desktop\WorkOs
npm install
npm run dev
```

En développement, le verrouillage est **toujours désactivé** (`MODE_DEV`) et la fenêtre n’est pas en plein écran. Le badge bleu « DEV » s’affiche à côté du logo.

Autres commandes utiles :

| Commande | Ce qu’elle fait |
| --- | --- |
| `npm test` | lance les tests automatiques |
| `npm run typecheck` | vérifie le code TypeScript |
| `npm run dist` | fabrique l’installateur dans `dist\` |
| `npm run logos` | recopie les logos depuis Simple Icons |

---

## 2. Premier lancement

1. Animation « WorkOS » (un clic ou une touche la passe).
2. **Choisis ton mot de passe** (6 caractères minimum). Il sera demandé pour quitter, ouvrir les réglages et modifier les listes.
3. WorkOS affiche **une seule fois ton code de secours** (`XXXX-XXXX-XXXX-XXXX`). **Écris-le sur papier** et range-le. Il permet de changer le mot de passe si tu l’oublies.
4. « Qu’est-ce que tu crées aujourd’hui ? » : écris ton objectif (projet, durée et catégorie sont optionnels).

---

## 3. Utiliser WorkOS

| Où | Quoi |
| --- | --- |
| **Accueil** | Widgets à personnaliser (bouton « Personnaliser » : déplacer, taille S/M/L, retirer, ajouter). |
| **Accueil (détail)** | Message du jour, objectif, score Focus / temps de création / série, projets en cours, catégories de logiciels, recherche (tape n’importe où), Pomodoro, musique et ambiance, défi du jour. |
| Logiciel en couleur | Installé : un clic le lance (pour Unreal, choix de la version). |
| Logiciel grisé | Pas installé : un clic propose de **l’installer** (winget) ou d’ouvrir sa page officielle. |
| Clic droit sur un logiciel | Épingler aux favoris, masquer. |
| Bouton **+** | Ajouter un logiciel à la main. |
| « Ouverts en ce moment » | Revenir d’un clic à un logiciel déjà ouvert. |
| **Projets** | Projets, fichiers à lancer, sections, tâches, échéances, % de complétion, projets récents détectés. |
| **Stats** | Temps par jour / semaine / mois, par logiciel, catégorie, projet et site ; calendrier ; niveau ; badges ; historique ; export CSV. |
| **Fichiers** | Explorateur de fichiers : accès rapide, disques, recherche, miniatures, clic droit, glisser un fichier vers un logiciel. |
| **Tutos** | Recherche YouTube sans distractions, sites de formation, **sons, images et textures gratuits**, historique des tutos. Quand tu passes dans un logiciel, la vidéo sort en **fenêtre flottante**. |
| Globe (en haut) | Navigateur intégré, limité aux sites autorisés. |
| Capsule réseau / son / heure (en haut à droite) | **Centre de contrôle** : réseau, mode nuit, volume, thèmes, verrouiller / veille / redémarrer / éteindre, Réglages (sans mot de passe, sauf sites autorisés, mot de passe et sécurité), Quitter (mot de passe, puis 30 s pour vérifier que tu le veux vraiment). |
| Bulle en bas à droite | Assistant IA : Claude, ChatGPT, Gemini, bouton Capture, détachable en fenêtre flottante. |
| Note (en haut) | Musique intégrée : Spotify, Apple Music, YouTube Music, Deezer, SoundCloud, Tidal, Amazon Music. |
| Bulle de message (en haut) | Messages : Instagram (messages seulement, sans Reels), Snapchat, WhatsApp, Messenger, Discord, Telegram. |
| Thèmes | 9 thèmes de couleur, dans le Centre de contrôle. |
| Barre WorkOS (bas de l’écran) | Au-dessus de tes logiciels : logo (retour à WorkOS), bouton grille (**menu Démarrer**), aperçu des fenêtres au survol, widgets au choix (Pomodoro, Musique, Horloge, Série, Processeur/mémoire, Volume), Centre de contrôle et Messages **flottants** (par-dessus ton logiciel), toutes tes fenêtres ouvertes (regroupées par appli), objectif, **IA flottante** (reste au-dessus de tes applis), Messages, Réglages, conversations épinglées, apps ouvertes, minuteur, musique. |
| Étagère (bas à droite) | Tes téléchargements : écouter un son, le **glisser dans ton logiciel**, ou le **ranger dans un projet** (dossier Sons / Images / Ressources). |
| Messages | ★ Épingler une conversation pour la rouvrir d’un clic (aussi dans la barre du bas). Bouton ⚙ : choisir les applis affichées. |
| Objectif | Case « Verrouiller WorkOS pendant X » : impossible de quitter avant la fin (sauf code de secours). |

Raccourcis clavier :

| Raccourci | Action |
| --- | --- |
| **Ctrl+Maj+Espace** | revenir à l’accueil de WorkOS, de n’importe où |
| **Ctrl+Maj+A** | ouvrir / fermer l’assistant IA |
| **Touche Windows** (seule) | menu Démarrer de WorkOS (version installée ; réglage « Touche Windows ») |
| **Ctrl+K** ou **Alt+Espace** | palette : lancer un logiciel, un projet, une action en tapant son nom |
| Flèches, Entrée, Échap | naviguer entre les tuiles, lancer, revenir |
| **Espace** (dans Fichiers) | coup d’œil : voir un fichier en grand sans l’ouvrir (flèches pour le suivant) |

### La barre des tâches de Windows et la barre WorkOS

- Pendant que WorkOS tourne, **la barre des tâches de Windows est cachée** (sur tous les comptes) et **remise exactement comme avant** quand tu quittes WorkOS. Réglage : « Cacher la barre des tâches Windows ».
- Elle est remplacée par la **barre WorkOS** : elle ne montre que les logiciels ouverts en ce moment, reste cachée sous le bord de l’écran et glisse vers le haut quand ta souris touche le bas de l’écran. X au survol pour fermer un logiciel.
- Quand tu lances un logiciel, WorkOS affiche « Ouverture de… » jusqu’à ce que sa fenêtre soit prête, puis le logiciel passe devant (tu ne vois jamais le bureau). Pour revenir : logo de la barre WorkOS ou **Ctrl+Maj+Espace**.
- Sur le compte **Creation** (mode verrouillé), il n’y a de toute façon ni barre des tâches ni menu Démarrer.

---

## 4. Modifier les listes (fichiers JSON)

Tout ce que tu pourrais vouloir changer est dans le dossier **config** :

- en développement : `C:\Users\Natha\Desktop\WorkOs\config\`
- une fois installé : `%APPDATA%\WorkOS\config\` (bouton « Ouvrir le dossier config » dans les Réglages)

Ouvre le fichier avec le Bloc-notes ou VS Code, modifie, enregistre, puis relance WorkOS. Garde bien les guillemets et les virgules : chaque fichier commence par une ligne `_aide` qui explique son contenu.

| Fichier | Contenu |
| --- | --- |
| `catalogue.json` | Catégories et logiciels (nom, exécutables à chercher, chemins probables, logo), programmes autorisés et interdits en mode verrouillé. |
| `installation.json` | Comment installer chaque logiciel manquant (paquet winget ou page officielle). |
| `sites.json` | Sites autorisés dans le navigateur (aussi modifiable dans les Réglages). |
| `ecole.json` | Adresses de ton Omnivox / Léa et de ton Moodle (aussi dans les Réglages). |
| `ia.json` | Assistants IA du panneau et leur adresse. |
| `youtube.json` | Règles de « tutos seulement » : catégories, mots-clés, durée des pénalités. |
| `musique.json` | Services de musique (panneau Musique). |
| `messages.json` | Applis du panneau Messages et pages permises (ce qui bloque les Reels). |
| `reglages.json` | Valeurs par défaut : Pomodoro, sons, mode nuit, bien-être, score Focus, raccourcis… |
| `theme.json` | Couleurs de l’interface et des catégories. |

**Sons** : voir `sons/LISEZMOI.txt` pour mettre tes propres sons d’interface et d’ambiance.

---

## 5. Mode verrouillé (kiosque)

Le mode verrouillé transforme un **compte Windows dédié, « Creation »**, en poste de création : WorkOS y remplace le bureau, le Gestionnaire des tâches est désactivé, la touche Windows est bloquée et les programmes non autorisés sont fermés. **Ton compte principal n’est jamais touché** : c’est lui qui sert de porte de sortie.

> **Important** : ne lance le script qu’après avoir lu toute cette section, et teste toutes les sorties (section 6) avant de t’en servir pour de vrai.

### Installer

1. Installe WorkOS avec l’installateur (section 1).
2. Sur **ton compte principal**, ouvre le menu Démarrer, tape `PowerShell`, clic droit → **Exécuter en tant qu’administrateur**.
3. Regarde d’abord ce que le script va faire, sans rien changer :

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Program Files\WorkOS\resources\scripts\installer-kiosque.ps1" -Simulation
```

4. Lance-le pour de vrai :

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Program Files\WorkOS\resources\scripts\installer-kiosque.ps1"
```

5. Le script crée le compte standard « Creation » (tu choisis son mot de passe Windows), puis te demande de **te connecter une fois à ce compte** (Ctrl+Alt+Suppr → Changer d’utilisateur), d’attendre le bureau, de te déconnecter, et de **relancer la même commande** depuis ton compte principal.
6. Option : ajoute `-ConnexionAuto` pour que le PC se connecte tout seul au compte Creation au démarrage. Windows garde alors ce mot de passe dans le registre (lisible par un administrateur). L’outil gratuit **Autologon** de Microsoft Sysinternals fait la même chose en chiffrant le mot de passe : c’est plus sûr.

### Ce qui est modifié dans le registre

Chaque valeur est **sauvegardée avant d’être modifiée**, dans `C:\ProgramData\WorkOS\sauvegarde-kiosque.json`.

| Où (compte Creation uniquement, `HKEY_USERS\<Creation>`) | Valeur | Pourquoi |
| --- | --- | --- |
| `Software\Microsoft\Windows NT\CurrentVersion\Winlogon` | `Shell` = lanceur de WorkOS | WorkOS remplace le bureau : pas de barre des tâches ni de menu Démarrer |
| `Software\Microsoft\Windows\CurrentVersion\Policies\System` | `DisableTaskMgr` = 1 | Gestionnaire des tâches désactivé (« Changer d’utilisateur » et « Se déconnecter » restent) |
| `Software\Microsoft\Windows\CurrentVersion\Policies\Explorer` | `NoWinKeys` = 1 | Raccourcis de la touche Windows désactivés |
| `Software\Microsoft\Windows\CurrentVersion\Policies\Explorer` | `NoRun` = 1 | Boîte « Exécuter » désactivée |
| `Environment` | `WORKOS_KIOSQUE` = 1 | WorkOS sait qu’il est en mode verrouillé |
| *(seulement avec `-ConnexionAuto`)* `HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon` | `AutoAdminLogon`, `DefaultUserName`, `DefaultDomainName`, `DefaultPassword` | Connexion automatique au compte Creation |

Rien d’autre n’est modifié : ni ton compte principal, ni tes fichiers, ni tes logiciels.

### Comment fonctionne le compte Creation

- À la connexion, `lanceur-kiosque.ps1` lance WorkOS en plein écran verrouillé. **Si WorkOS plante, il est relancé** (5 fois maximum en 2 minutes ; au-delà, la session se ferme).
- Quand tu **quittes WorkOS avec ton mot de passe** (+ 30 s), la session se ferme et tu reviens à l’écran de connexion.
- Toutes les 3 s, WorkOS ferme les programmes hors liste (d’abord poliment, puis de force 5 s plus tard), y compris ceux lancés depuis un terminal ou VS Code. Il ne touche jamais aux composants de Windows ni aux outils nécessaires (Epic Games Launcher, compilateurs…). Pour autoriser un programme : ajoute son `.exe` dans `processusAutorises` de `catalogue.json`.
- Les statistiques et projets du compte Creation sont dans **son** dossier `%APPDATA%\WorkOS` (séparés de ceux de ton compte principal).

### Désinstaller (tout remettre comme avant)

Depuis ton compte principal, PowerShell en administrateur :

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Program Files\WorkOS\resources\scripts\desinstaller-kiosque.ps1"
```

Ajoute `-SupprimerCompte` pour supprimer aussi le compte Windows Creation, ou `-Simulation` pour voir ce qui serait fait.

---

## 6. Tester les sorties (avant de t’en servir pour de vrai)

Fais ces 6 tests juste après l’installation du mode verrouillé. Coche-les sur papier.

1. **Changer d’utilisateur** : dans le compte Creation, appuie sur **Ctrl+Alt+Suppr** → « Changer d’utilisateur » → connecte-toi à ton compte principal. ✅ Tu dois y arriver.
2. **Se déconnecter** : Ctrl+Alt+Suppr → « Se déconnecter ». ✅ Retour à l’écran de connexion.
3. **Quitter avec le mot de passe** : cadenas → mot de passe → attendre 30 s → « Quitter WorkOS ». ✅ La session se ferme.
4. **Code de secours** : cadenas → « Mot de passe oublié ? » → code de secours + nouveau mot de passe. ✅ Le nouveau mot de passe marche (note le nouveau code de secours affiché !).
5. **Logiciels** : depuis le compte Creation, ouvre Unreal Engine, UEFN, Blender ; teste une fenêtre « Ouvrir / Enregistrer », un glisser-déposer, Epic Games Launcher. ✅ Tout marche.
6. **Désinstallation** : depuis ton compte principal, lance `desinstaller-kiosque.ps1 -Simulation`. ✅ La liste des valeurs à remettre s’affiche.

---

## 7. Je suis bloqué, que faire ?

**La barre des tâches de Windows a disparu ?** Elle revient toute seule quand tu quittes WorkOS. Si WorkOS a planté : relance WorkOS puis quitte-le normalement, ou appuie sur **Ctrl+Maj+Échap** → « Redémarrer la tâche » sur « Explorateur Windows » (et, si besoin, Paramètres → Personnalisation → Barre des tâches → décoche « Masquer automatiquement la barre des tâches »).

Pour le mode verrouillé, essaie dans l’ordre :

1. **Ctrl+Alt+Suppr** → « Changer d’utilisateur » → ton compte principal. Ça marche toujours : aucune app ne peut bloquer Ctrl+Alt+Suppr.
2. **Mot de passe oublié** : dans WorkOS, cadenas → « Mot de passe oublié ? » → code de secours. Après 5 erreurs, attends le délai affiché (il double à chaque erreur, 30 min maximum).
3. **Ctrl+Alt+Suppr → Se déconnecter**, puis connecte-toi à ton compte principal et lance `desinstaller-kiosque.ps1` (section 5).
4. **Redémarrer** : sur l’écran de connexion, bouton d’alimentation en bas à droite → Redémarrer. Si la connexion automatique est activée, maintiens **Maj (Shift)** pendant le démarrage pour l’éviter, ou choisis ton compte principal en bas à gauche de l’écran de connexion.
5. **Mode sans échec** (si plus rien ne marche) :
   1. Sur l’écran de connexion, maintiens **Maj (Shift)** et clique sur Alimentation → **Redémarrer**.
   2. **Dépannage → Options avancées → Paramètres → Redémarrer**, puis touche **4** (Activer le mode sans échec).
   3. Connecte-toi à **ton compte principal** (administrateur).
   4. Ouvre PowerShell en administrateur et lance `desinstaller-kiosque.ps1` (section 5).
   5. Redémarre normalement.
6. **Sans le script** (si la sauvegarde a disparu), depuis ton compte principal, PowerShell en administrateur :

```powershell
reg load HKU\Creation C:\Users\Creation\NTUSER.DAT
```

```powershell
reg delete "HKU\Creation\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /f
```

```powershell
reg delete "HKU\Creation\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f
```

```powershell
reg unload HKU\Creation
```

   Le compte Creation retrouve alors le bureau Windows normal. Pour la connexion automatique : `reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoAdminLogon /t REG_SZ /d 0 /f`.

---

## 8. Confidentialité et données

- Base de données : `%APPDATA%\WorkOS\data\suivi.db` (en développement : `data\suivi.db`). Rien n’est envoyé en ligne.
- Mot de passe et code de secours : seulement leur empreinte bcrypt.
- Export CSV : onglet Stats → « Export CSV ».
- Connexions aux IA, à YouTube, à Office : gardées dans le profil de l’app, comme dans un navigateur.

Voir `PROGRESSION.md` pour l’historique de construction, les décisions et les bugs connus, et `CREDITS.md` pour l’origine des ressources.
