// Cartes à collectionner « Élan » : 142 cartes (8 séries de 15, 2 Couronnes, 20 cartes Éclat
// qu'on ne trouve que dans les boosters brillants). Partagé entre le processus principal (tirages)
// et l'interface (dessins, collection).

export type Rarete = 'C' | 'P' | 'R' | 'E' | 'L' | 'M' | 'K'
export const ORDRE_RARETES: Rarete[] = ['C', 'P', 'R', 'E', 'L', 'M', 'K']

export interface Serie {
  nom: string
  theme: string
  couleur: string
}

export const SERIES: Serie[] = [
  { nom: 'Aube', theme: 'Discipline', couleur: '#FF9F7A' },
  { nom: 'Sommets', theme: 'Persévérance', couleur: '#7FA8DE' },
  { nom: 'Océan', theme: 'Calme', couleur: '#22AFC4' },
  { nom: 'Cosmos', theme: 'Ambition', couleur: '#7C5CFF' },
  { nom: 'Forêt', theme: 'Croissance', couleur: '#4FA772' },
  { nom: 'Atelier', theme: 'Création', couleur: '#C9733F' },
  { nom: 'Esprits sauvages', theme: 'Courage', couleur: '#D6A23A' },
  { nom: 'Mythes', theme: 'Légende', couleur: '#B455C9' },
  { nom: 'Édition dorée', theme: 'Couronne', couleur: '#E0B23A' },
  { nom: 'Éclat', theme: 'Brillante', couleur: '#7FD8FF' }
]
/** Série Éclat : uniquement dans les boosters brillants, toutes Rares ou mieux, et plus brillantes. */
export const SERIE_ECLAT = 9

export const RARETES: Record<Rarete, { nom: string; couleur: string }> = {
  C: { nom: 'Commune', couleur: '#D4DAE6' },
  P: { nom: 'Peu commune', couleur: '#5FD39A' },
  R: { nom: 'Rare', couleur: '#4F8BFF' },
  E: { nom: 'Épique', couleur: '#A06BFF' },
  L: { nom: 'Légendaire', couleur: '#FFC94A' },
  M: { nom: 'Mythique', couleur: '#FF7AD9' },
  K: { nom: 'Couronne', couleur: '#FFD86B' }
}

export interface CarteDef {
  n: number
  nom: string
  r: Rarete
  serie: number
  dessin: string
  citation: string
  auteur: string
}

const BRUT: [string, Rarete, number, string, string, string][] = [
  ["Premier pas", "C", 0, "Empreintes de pas dans le sable qui filent vers le soleil levant", "Un voyage de mille lieues commence par un premier pas.", "Lao Tseu"],
  ["Le Réveil", "C", 0, "Vieux réveil à cloches sur un rebord de fenêtre, premiers rayons", "L’avenir appartient à ceux qui se lèvent tôt.", "Proverbe"],
  ["Café fumant", "C", 0, "Tasse fumante dont la vapeur dessine une petite étoile", "Un café, une intention, et la journée t’appartient.", "WorkOS"],
  ["Fenêtre ouverte", "C", 0, "Volets ouverts sur des collines dorées, rideau qui flotte", "Ouvre la fenêtre : la journée t’attendait.", "WorkOS"],
  ["Rosée", "C", 0, "Grosse goutte sur une feuille, le soleil s’y reflète", "Goutte à goutte, l’eau creuse la pierre.", "Ovide"],
  ["Le Coq", "C", 0, "Coq perché sur une barrière, découpé sur le soleil", "Chante avant d’avoir envie : l’envie suit.", "WorkOS"],
  ["Course de l’aube", "P", 0, "Silhouette qui court sur une crête, longues ombres", "Le corps suit l’esprit qui a décidé.", "WorkOS"],
  ["Carnet du matin", "P", 0, "Carnet ouvert, stylo, trois cases cochées", "Écris trois choses. Fais-en une. Recommence demain.", "WorkOS"],
  ["Montgolfière", "P", 0, "Montgolfière rayée qui s’élève au-dessus de la brume", "Lâche ce qui pèse, et tu monteras.", "WorkOS"],
  ["Hirondelles", "P", 0, "Trois hirondelles qui filent au-dessus d’un champ de blé", "Hâte-toi de bien vivre : chaque jour est à lui seul une vie.", "Sénèque"],
  ["Salut au soleil", "R", 0, "Silhouette en posture de yoga sur un rocher, disque solaire immense", "Au petit jour, quand tu as du mal à te lever, dis-toi : je me lève pour faire mon œuvre d’homme.", "Marc Aurèle"],
  ["Tournesols", "R", 0, "Champ de tournesols tous tournés vers le soleil levant", "Tourne-toi vers ce qui te fait grandir.", "WorkOS"],
  ["Train du matin", "E", 0, "Train à vapeur sur un viaduc, lumière rose, vapeur dorée", "Pendant qu’on la remet à plus tard, la vie passe.", "Sénèque"],
  ["Lever d’or", "L", 0, "Soleil immense sur une mer de nuages, une silhouette debout au sommet", "Chaque matin, tu repars de zéro. C’est ta plus belle chance.", "WorkOS"],
  ["L’Oiseau-Soleil", "M", 0, "Grand oiseau de lumière dont les ailes sont des rayons qui tournent", "Cueille le jour.", "Horace"],
  ["Cairn", "C", 1, "Pierres empilées au bord d’un sentier, vallée dans la brume", "Celui qui déplace une montagne commence par les petites pierres.", "Proverbe chinois"],
  ["Lacets", "C", 1, "Sentier en zigzag qui grimpe vers un col", "Le chemin vers le sommet n’est jamais tout droit.", "WorkOS"],
  ["Edelweiss", "C", 1, "Fleur d’edelweiss entre deux rochers", "Ce qui pousse dans la difficulté ne craint plus le froid.", "WorkOS"],
  ["Piolet", "C", 1, "Piolet planté dans la neige, corde enroulée", "Un pas, une prise, un souffle. Encore.", "WorkOS"],
  ["Refuge", "C", 1, "Cabane de pierre à la fenêtre allumée, dans la neige", "Repose-toi, mais ne renonce pas.", "WorkOS"],
  ["Lac miroir", "C", 1, "Lac parfaitement calme qui reflète les pics", "Sois calme comme le lac : tout s’y reflète, rien ne le trouble.", "WorkOS"],
  ["Bouquetin", "P", 1, "Bouquetin aux grandes cornes sur une corniche", "Là où d’autres voient un mur, il voit une prise.", "WorkOS"],
  ["Camp de base", "P", 1, "Tente éclairée de l’intérieur sous un ciel étoilé", "Le sommet se prépare au camp de base.", "WorkOS"],
  ["Téléphérique", "P", 1, "Cabine rouge suspendue au-dessus du vide", "Aide-toi, le Ciel t’aidera.", "La Fontaine"],
  ["Cordée", "P", 1, "Trois grimpeurs reliés par une corde sur une arête", "Seul on va plus vite, ensemble on va plus loin.", "Proverbe africain"],
  ["Glacier bleu", "R", 1, "Crevasse d’un bleu lumineux entre les séracs", "Ce qui barre la route fait faire du chemin.", "Marc Aurèle"],
  ["Après l’orage", "R", 1, "Arc-en-ciel au-dessus d’une vallée encore mouillée", "Pas de sommet sans un peu de tempête.", "WorkOS"],
  ["La Paroi", "E", 1, "Grimpeur suspendu à une paroi immense, vue plongeante", "S’il ne manque qu’un panier de terre et que je m’arrête, c’est moi qui m’arrête.", "Confucius"],
  ["Le Drapeau", "L", 1, "Drapeau planté au sommet, mer de nuages dorée", "À vaincre sans péril, on triomphe sans gloire.", "Corneille"],
  ["L’Esprit de la montagne", "M", 1, "Pic sous une aurore boréale qui ondule, la neige dessine un visage serein", "Sois comme la montagne : immobile dans le vent, plus haute que la tempête.", "WorkOS"],
  ["Coquillage", "C", 2, "Coquillage nacré sur le sable mouillé", "La patience fait les perles.", "WorkOS"],
  ["Bouteille à la mer", "C", 2, "Bouteille avec un message qui flotte sur les vagues", "Envoie ton travail au monde : il trouvera son rivage.", "WorkOS"],
  ["L’Ancre", "C", 2, "Ancre posée sur le fond, bulles qui remontent", "Ancre ton attention. La tempête passera.", "WorkOS"],
  ["Mouette", "C", 2, "Mouette qui plane au-dessus de l’écume", "Laisse le vent porter ce que tu ne contrôles pas.", "WorkOS"],
  ["Méduse", "C", 2, "Méduse lumineuse dans le bleu profond", "Avance doucement, mais avance.", "WorkOS"],
  ["Marée basse", "C", 2, "Étoile de mer sur un rocher, flaques qui brillent", "La marée revient toujours. Ton élan aussi.", "WorkOS"],
  ["Tortue de mer", "P", 2, "Tortue qui nage dans les rayons du soleil", "Qui va lentement va sûrement.", "Proverbe"],
  ["Voilier", "P", 2, "Voilier blanc au large, soleil couchant", "Il n’est pas de vent favorable pour qui ne sait où il va.", "Sénèque"],
  ["Dauphins", "P", 2, "Deux dauphins qui sautent en arc", "Travaille avec joie : la vague te portera.", "WorkOS"],
  ["L’Île", "P", 2, "Petite île avec un palmier, eau turquoise", "Le silence est l’île où naissent les idées.", "WorkOS"],
  ["Le Phare", "R", 2, "Phare rayé sur son rocher, faisceau qui balaie la nuit", "Sois ton propre phare.", "WorkOS"],
  ["Récif", "R", 2, "Récif de corail coloré, banc de poissons", "Chaque corail est minuscule. Ensemble, ils bâtissent des îles.", "WorkOS"],
  ["Scaphandrier", "E", 2, "Scaphandrier ancien qui découvre une épave lumineuse", "Plonge profond : c’est là que dorment les trésors.", "WorkOS"],
  ["La Grande Vague", "L", 2, "Vague immense qui s’enroule, un surfeur minuscule dedans", "Ne demande pas que les choses arrivent comme tu veux ; veuille qu’elles arrivent comme elles arrivent.", "Épictète"],
  ["La Baleine céleste", "M", 2, "Baleine qui nage dans le ciel étoilé, des étoiles coulent de sa queue", "Sois immense, en silence.", "WorkOS"],
  ["Télescope", "C", 3, "Télescope sur un toit, croissant de lune", "Regarde loin, travaille près.", "WorkOS"],
  ["Étoile filante", "C", 3, "Étoile filante au-dessus de collines sombres", "Un vœu ne suffit pas : va le chercher.", "WorkOS"],
  ["L’Échelle", "C", 3, "Échelle posée contre le croissant de lune", "Vise la lune, barreau par barreau.", "WorkOS"],
  ["Satellite", "C", 3, "Satellite aux panneaux dorés au-dessus de la Terre", "Garde ton orbite : la régularité bat le talent.", "WorkOS"],
  ["Comète", "C", 3, "Comète à longue chevelure bleue", "Brille fort, mais reviens souvent.", "WorkOS"],
  ["Constellation", "C", 3, "Étoiles reliées qui forment une flèche", "Relie les points : chaque jour en est un.", "WorkOS"],
  ["Décollage", "P", 3, "Fusée qui décolle dans un nuage de fumée", "Pour exécuter de grandes choses, il faut vivre comme si on ne devait jamais mourir.", "Vauvenargues"],
  ["Astronaute", "P", 3, "Astronaute qui flotte, relié par un câble", "Le hasard ne favorise que les esprits préparés.", "Louis Pasteur"],
  ["Planète à anneaux", "P", 3, "Planète aux anneaux inclinés, lunes autour", "Fais tourner tes journées autour de ce qui compte.", "WorkOS"],
  ["Observatoire", "P", 3, "Dôme ouvert sur la Voie lactée", "Le génie n’est qu’une plus grande aptitude à la patience.", "Buffon"],
  ["Station orbitale", "R", 3, "Station spatiale devant une Terre bleue", "Bâtis module par module.", "WorkOS"],
  ["Galaxie", "R", 3, "Galaxie spirale rose et bleue", "Il faut avoir un chaos en soi pour accoucher d’une étoile qui danse.", "Nietzsche"],
  ["Pas sur la Lune", "E", 3, "Empreinte de botte sur le sol lunaire, la Terre se lève", "Le commencement est la moitié de tout.", "Platon"],
  ["Trou noir", "L", 3, "Disque de lumière qui tourne autour d’un trou noir", "Concentre-toi au point que rien ne t’échappe.", "WorkOS"],
  ["Naissance d’une étoile", "M", 3, "Nébuleuse colorée, une étoile qui pulse en son cœur", "La fortune sourit aux audacieux.", "Virgile"],
  ["La Graine", "C", 4, "Pousse qui sort de terre avec ses deux premières feuilles", "L’arbre qu’on peut à peine embrasser est né d’une minuscule pousse.", "Lao Tseu"],
  ["Champignons", "C", 4, "Trois champignons sous une feuille, lucioles", "Grandis en silence. Le monde verra plus tard.", "WorkOS"],
  ["Feuille d’automne", "C", 4, "Feuille rousse qui tombe en tourbillon", "Lâche ce qui est fini pour faire place à ce qui vient.", "WorkOS"],
  ["Ruisseau", "C", 4, "Ruisseau entre des pierres moussues", "L’eau ne force jamais. Elle insiste.", "WorkOS"],
  ["Le Nid", "C", 4, "Nid avec trois œufs bleus sur une branche", "Petit à petit, l’oiseau fait son nid.", "Proverbe"],
  ["Écureuil", "C", 4, "Écureuil qui tient un gland", "Ce que tu ranges aujourd’hui te nourrit demain.", "WorkOS"],
  ["Renard", "P", 4, "Renard roux assis dans les fougères, forêt dans la brume", "Sois rusé avec ton temps.", "WorkOS"],
  ["Cabane perchée", "P", 4, "Cabane dans un arbre, échelle de corde", "Construis ton refuge, planche après planche.", "WorkOS"],
  ["Hibou", "P", 4, "Hibou sur une branche devant la pleine lune", "La nuit porte conseil ; le matin, l’action.", "WorkOS"],
  ["Sapins sous la neige", "P", 4, "Sapins enneigés, flocons", "Même en hiver, les racines travaillent.", "WorkOS"],
  ["Cerf", "R", 4, "Cerf majestueux dans la brume, rayons entre les arbres", "Avance avec grâce, même quand c’est dur.", "WorkOS"],
  ["Bonsaï", "R", 4, "Bonsaï taillé avec soin sur une pierre", "Hâtez-vous lentement, et sans perdre courage.", "Boileau"],
  ["Clairière aux lucioles", "E", 4, "Clairière de nuit remplie de lucioles", "Chaque petite lumière compte dans le noir.", "WorkOS"],
  ["Le Chêne millénaire", "L", 4, "Chêne gigantesque aux racines profondes, lumière dorée", "Le meilleur moment pour planter un arbre, c’était il y a vingt ans. Le deuxième, c’est maintenant.", "Proverbe chinois"],
  ["L’Arbre-Monde", "M", 4, "Arbre dont les branches portent des étoiles, feuilles de lumière qui tombent", "Celui qui se vainc lui-même est fort.", "Lao Tseu"],
  ["Crayon taillé", "C", 5, "Crayon et copeaux en spirale", "Pas un jour sans une ligne.", "Apelle, selon Pline"],
  ["L’Ampoule", "C", 5, "Ampoule allumée au filament en forme d’étoile", "Le génie, c’est 1 % d’inspiration et 99 % de transpiration.", "Thomas Edison"],
  ["Palette", "C", 5, "Palette de peintre et pinceaux, taches de couleur", "Vingt fois sur le métier remettez votre ouvrage.", "Boileau"],
  ["Lampe de bureau", "C", 5, "Lampe articulée qui éclaire une feuille blanche", "Allume la lampe, ferme les onglets, commence.", "WorkOS"],
  ["Engrenages", "C", 5, "Trois engrenages imbriqués", "Les petites roues font tourner les grandes.", "WorkOS"],
  ["Casque audio", "C", 5, "Casque entouré d’ondes sonores", "Mets ta musique et entre dans ta bulle.", "WorkOS"],
  ["L’Enclume", "P", 5, "Enclume, marteau et étincelles", "C’est en forgeant qu’on devient forgeron.", "Proverbe"],
  ["Appareil photo", "P", 5, "Appareil argentique, éclair du flash", "Cadre ce qui compte, coupe le reste.", "WorkOS"],
  ["Manette", "P", 5, "Manette devant un écran qui montre un monde", "Crée le jeu auquel tu voudrais jouer.", "WorkOS"],
  ["Tablette graphique", "P", 5, "Stylet qui trace une ligne lumineuse", "Le mieux est l’ennemi du bien.", "Voltaire"],
  ["Clap", "R", 5, "Clap de cinéma dans le faisceau d’un projecteur", "Action ! Le reste se règle au montage.", "WorkOS"],
  ["Piano", "R", 5, "Piano à queue sous une verrière, notes qui s’envolent", "Quand je danse, je danse ; quand je dors, je dors.", "Montaigne"],
  ["L’Atelier de nuit", "E", 5, "Atelier rempli d’outils, lampe allumée, ville par la fenêtre", "Il faut travailler, sinon par goût, au moins par désespoir.", "Baudelaire"],
  ["La Forge", "L", 5, "Forgeron qui frappe une lame incandescente, gerbes d’étincelles", "Il faut battre le fer pendant qu’il est chaud.", "Proverbe"],
  ["La Plume infinie", "M", 5, "Plume dont l’encre dessine une galaxie qui s’écoule", "Les grandes choses se font par une série de petites choses assemblées.", "Van Gogh"],
  ["Fourmi", "C", 6, "Fourmi qui porte une feuille trois fois plus grande qu’elle", "Porte plus que tu ne crois pouvoir.", "WorkOS"],
  ["Abeille", "C", 6, "Abeille sur une fleur, alvéoles dorées", "Travaillez, prenez de la peine : c’est le fonds qui manque le moins.", "La Fontaine"],
  ["Tortue", "C", 6, "Tortue sur un chemin, un lièvre endormi au loin", "Rien ne sert de courir ; il faut partir à point.", "La Fontaine"],
  ["Colibri", "C", 6, "Colibri devant une fleur rouge", "Fais ta part.", "Légende du colibri"],
  ["Hérisson", "C", 6, "Hérisson roulé dans les feuilles mortes", "Protège ta concentration. Le reste peut attendre.", "WorkOS"],
  ["Castor", "C", 6, "Castor qui bâtit son barrage", "Un rondin à la fois, on retient une rivière.", "WorkOS"],
  ["Lynx", "P", 6, "Lynx dans la neige, regard perçant", "Garde l’œil vif et l’esprit calme.", "WorkOS"],
  ["Ours", "P", 6, "Ours brun qui pêche dans une cascade", "Sois patient comme l’ours au bord de l’eau.", "WorkOS"],
  ["Faucon", "P", 6, "Faucon en piqué, ailes repliées", "Repère ton but. Fonce.", "WorkOS"],
  ["Éléphants", "P", 6, "Éléphante et son petit sous un baobab", "La force tranquille ne se presse pas.", "WorkOS"],
  ["Lion", "R", 6, "Lion couché sur un rocher au coucher du soleil", "Patience et longueur de temps font plus que force ni que rage.", "La Fontaine"],
  ["Tigre", "R", 6, "Tigre dans les hautes herbes, yeux fixes", "Le caractère d’un homme est son destin.", "Héraclite"],
  ["Aigle royal", "E", 6, "Aigle aux ailes déployées au-dessus d’un canyon", "Vole au-dessus du bruit.", "WorkOS"],
  ["Cheval sauvage", "L", 6, "Étalon cabré dans la poussière dorée", "Ceux qui vivent, ce sont ceux qui luttent.", "Victor Hugo"],
  ["Le Loup des étoiles", "M", 6, "Loup fait de constellations qui hurle, ses étoiles scintillent", "Tombe sept fois, relève-toi huit.", "Proverbe japonais"],
  ["Rune", "C", 7, "Pierre gravée d’une rune qui luit", "Grave tes promesses dans la pierre, pas dans le sable.", "WorkOS"],
  ["Clé ancienne", "C", 7, "Clé ornée qui flotte dans un halo", "La clé, c’est de commencer.", "WorkOS"],
  ["Fée en bocal", "C", 7, "Petite lueur ailée dans un bocal en verre", "Les petites magies de chaque jour font les grandes histoires.", "WorkOS"],
  ["Lanternes célestes", "C", 7, "Lanternes de papier qui s’envolent dans la nuit", "Laisse partir tes doutes avec le vent.", "WorkOS"],
  ["Sablier d’or", "C", 7, "Sablier au sable doré et scintillant", "Le temps passé à créer n’est jamais perdu.", "WorkOS"],
  ["Château dans les nuages", "C", 7, "Château lointain posé sur un nuage", "Si tu as bâti des châteaux en l’air, c’est là qu’ils doivent être. Pose maintenant les fondations dessous.", "Thoreau"],
  ["Licorne", "P", 7, "Licorne dans une clairière, crinière pastel", "Sois rare. Sois toi.", "WorkOS"],
  ["Griffon", "P", 7, "Griffon perché sur une tour en ruine", "Garde ce qui compte avec férocité.", "WorkOS"],
  ["Pégase", "P", 7, "Cheval ailé au-dessus des nuages", "Donne des ailes à tes idées : finis-les.", "WorkOS"],
  ["Renard à neuf queues", "P", 7, "Renard blanc aux neuf queues de flammes bleues", "La sagesse vient avec les années de pratique.", "WorkOS"],
  ["Kraken", "R", 7, "Tentacules qui surgissent d’une mer d’encre sous la lune", "Affronte le monstre tant qu’il est petit.", "WorkOS"],
  ["Golem", "R", 7, "Golem de pierre couvert de mousse et de cristaux", "Ce qui se construit lentement dure longtemps.", "WorkOS"],
  ["Sphinx", "E", 7, "Sphinx devant les pyramides, ciel étoilé", "Connais-toi toi-même.", "Temple de Delphes"],
  ["Le Dragon", "L", 7, "Dragon enroulé autour d’un pic, souffle de feu", "Ce qui ne me tue pas me rend plus fort.", "Nietzsche"],
  ["Le Phénix", "M", 7, "Phénix qui renaît de ses cendres, ailes de feu qui battent", "Chaque fin est un nouveau départ.", "WorkOS"],
  ["La Couronne du créateur", "K", 8, "Couronne d’or posée sur un établi, rayons dorés", "Tu n’as pas trouvé ta voie : tu l’as construite, heure par heure.", "WorkOS"],
  ["WorkOS d’or", "K", 8, "Le logo Deux vitres en or massif, sous une couronne, dans un halo", "Chaque minute de création compte.", "WorkOS"],
  ["Prisme", "R", 9, "Prisme de verre qui décompose un rayon en arc-en-ciel", "Une seule lumière, mille couleurs : c’est toi quand tu crées.", "WorkOS"],
  ["Cristal", "R", 9, "Grappe de cristaux violets qui scintillent dans une grotte", "La pression fait les cristaux.", "WorkOS"],
  ["Goutte d’or", "R", 9, "Goutte d’or qui tombe dans un bassin sombre, cercles de lumière", "Chaque goutte d’effort fait des vagues.", "WorkOS"],
  ["Luciole d’or", "R", 9, "Luciole dorée au-dessus d’un étang de nuit, reflets", "Même petite, ta lumière se voit de loin.", "WorkOS"],
  ["Vitrail", "R", 9, "Rosace de vitrail traversée par le soleil", "La lumière passe à travers ce que tu as construit.", "WorkOS"],
  ["Feu d’artifice", "R", 9, "Gerbes de feu d’artifice au-dessus d’une ville endormie", "Célèbre chaque petite victoire.", "WorkOS"],
  ["Lune de nacre", "R", 9, "Pleine lune nacrée sur une mer d’argent", "Brille même quand personne ne regarde.", "WorkOS"],
  ["Méduse prisme", "R", 9, "Méduse arc-en-ciel dans l’eau sombre", "Avance au rythme de ta propre lumière.", "WorkOS"],
  ["Paon de lumière", "E", 9, "Paon qui déploie une roue de plumes lumineuses", "Montre ton travail : il mérite d’être vu.", "WorkOS"],
  ["Koï d’or", "E", 9, "Deux carpes koï dorées qui tournent l’une autour de l’autre", "La carpe qui remonte la cascade devient dragon.", "Légende chinoise"],
  ["Aurore polaire", "E", 9, "Rideaux d’aurore vert et violet au-dessus d’un lac gelé", "Les plus belles lumières viennent après les nuits les plus longues.", "WorkOS"],
  ["Diamant", "E", 9, "Diamant taillé qui projette des éclats de lumière", "Un diamant, c’est du charbon qui a tenu bon.", "WorkOS"],
  ["Étoile polaire", "E", 9, "Étoile polaire au-dessus d’un voyageur et de sa lanterne", "Garde ton cap, même quand tout tourne autour.", "WorkOS"],
  ["Soleil de minuit", "E", 9, "Soleil rasant sur des glaciers roses, à minuit", "Ta journée finit quand ton œuvre avance.", "WorkOS"],
  ["Cerf de cristal", "L", 9, "Cerf aux bois de cristal dans une forêt bleue", "Sois clair, sois fort, sois toi.", "WorkOS"],
  ["Baleine aurore", "L", 9, "Baleine qui saute dans une aurore boréale", "Plonge, puis remonte vers la lumière.", "WorkOS"],
  ["Tigre de lumière", "L", 9, "Tigre dessiné de lignes de lumière arc-en-ciel", "Ta force, c’est ta constance.", "WorkOS"],
  ["Dragon d’opale", "L", 9, "Dragon nacré enroulé autour d’une lune", "Garde ton feu : il éclaire ta route.", "WorkOS"],
  ["Phénix de glace", "M", 9, "Phénix de glace et de lumière aux ailes de cristal", "Renais plus clair, à chaque fois.", "WorkOS"],
  ["Le Cœur de l’Élan", "M", 9, "Étoile de cristal arc-en-ciel qui pulse au centre de rayons", "Tout ce que tu crées commence par une étincelle.", "WorkOS"]
]

export const CARTES: CarteDef[] = BRUT.map(([nom, r, serie, dessin, citation, auteur], i) => ({ n: i + 1, nom, r, serie, dessin, citation, auteur }))
export const NB_CARTES = CARTES.length
export const carte = (n: number) => CARTES[n - 1]
/** Les Légendaires, Mythiques, Couronnes et toutes les cartes Éclat ont un dessin qui couvre toute la carte. */
export const pleineIllustration = (c: CarteDef) => c.serie === SERIE_ECLAT || c.r === 'L' || c.r === 'M' || c.r === 'K'
export const estEclat = (c: CarteDef) => c.serie === SERIE_ECLAT

// ---- Taux de tirage (en %) : cartes 1 à 3, 4e carte, 5e carte, booster brillant ----
export const TAUX_1_3: Partial<Record<Rarete, number>> = { C: 88, P: 12 }
export const TAUX_4: Partial<Record<Rarete, number>> = { P: 75, R: 17, E: 5.5, L: 2, M: 0.45, K: 0.05 }
export const TAUX_5: Partial<Record<Rarete, number>> = { P: 45, R: 32, E: 14, L: 6.5, M: 2.2, K: 0.3 }
export const TAUX_BRILLANT: Partial<Record<Rarete, number>> = { R: 50, E: 30, L: 15, M: 5 }
/** 1 booster sur 25 est brillant. */
export const CHANCE_BRILLANT = 1 / 25
/** Après 15 boosters sans Légendaire ni mieux, la 5e carte du suivant en est une. */
export const GARANTIE_LEGENDAIRE = 15
/** Éclats d'étoile gagnés par double, et prix pour fabriquer une carte manquante (hors Couronnes et Éclat). */
export const ECLATS_DOUBLE: Record<Rarete, number> = { C: 5, P: 10, R: 25, E: 60, L: 150, M: 400, K: 1000 }
export const COUT_FABRIQUER: Partial<Record<Rarete, number>> = { C: 40, P: 80, R: 200, E: 500, L: 1200, M: 3000 }
export const fabricable = (c: CarteDef) => !estEclat(c) && COUT_FABRIQUER[c.r] !== undefined

/** 30 minutes de création = un booster. */
export const SECONDES_BOOSTER = 1800

/** État de la collection (gardé sur le PC). */
export interface EtatCartes {
  /** boosters en attente (la brillance est tirée à l'ouverture) */
  stock: number
  ouverts: number
  /** ancien compteur (une heure = un booster), gardé pour reprendre là où on en était */
  heuresCreditees: number
  /** tranches de 30 min de création déjà changées en boosters */
  tranchesCreditees?: number
  collection: Record<number, number>
  eclats: number
  sansLegendaire: number
  premierOffert: boolean
  brillantsOuverts: number
}

export interface ResultatBooster {
  brillant: boolean
  cartes: { n: number; nouvelle: boolean; eclats: number }[]
}
