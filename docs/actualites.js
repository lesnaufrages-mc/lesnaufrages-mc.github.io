/* LES ACTUALITÉS DU SITE
   Pour ajouter une actu : copie un bloc { ... }, colle-le en haut de la liste et change le texte.
   - date      : "AAAA-MM-JJ"
   - categorie : "discord", "minecraft", "appli", "bot" ou "site"
   - epingle   : true pour la garder tout en haut (facultatif)
   - lien / bouton : un lien et le texte du bouton (facultatifs)
   - video / image : une vidéo du dossier videos/ et son image d'aperçu, ou une image seule (facultatifs)
   Attention : garde bien les guillemets "..." et la virgule entre chaque bloc. */
var ACTUALITES = [
  {
    date: "2026-12-03",
    categorie: "site",
    titre: "Nos mods Mount & Blade II: Bannerlord sont sortis",
    texte: "Trois mods gratuits pour Bannerlord (v1.5.7, War Sails compris), sur Nexus Mods et le Steam Workshop. Legio Invicta ajoute un arbre de troupes de légion romaine. Legio Prodita, son petit add-on, donne ces légionnaires à la Légion des Trahis. Amor et Imperium (1.5.2) gère le mariage et la romance (jusqu'à 20 épouses), une garde amazone pour les rois et empereurs, des évènements avec tes prisonniers et un menu de triches (F9 ou console aei.help), compatible avec les triches du jeu. Liens : Legio Invicta nexusmods.com/mountandblade2bannerlord/mods/15195, Legio Prodita /mods/15241, Amor et Imperium /mods/15208.",
    lien: "https://www.nexusmods.com/mountandblade2bannerlord/mods/15208",
    bouton: "Voir Amor et Imperium sur Nexus"
  },
  {
    date: "2026-11-29",
    categorie: "site",
    titre: "Imperium of Wars arrive sur itch.io, et on a un Ko-fi !",
    texte: "Imperium of Wars se joue maintenant aussi sur itch.io, gratuitement, dans ton navigateur. Tu préfères jouer sur PC, hors ligne ? La version Windows est en vente sur itch.io à 4,99 $, avec l'Édition Couronne incluse : 3 campagnes en plus, religions et croisades, intrigues, dynastie et 4 quêtes. Et si tu aimes ce qu'on fait (jeux, mods CK3, serveur Minecraft), tu peux nous offrir un café sur Ko-fi (ko-fi.com/lesnaufrages) : ça aide à payer les serveurs et à sortir la suite. Merci à tous !",
    lien: "https://lesnaufrages.itch.io/imperium-of-wars-couronne",
    bouton: "Voir la version PC sur itch.io"
  },
  {
    date: "2026-11-14",
    categorie: "minecraft",
    epingle: true,
    titre: "Le serveur Minecraft est de retour, sur Java ET Bedrock",
    texte: "Le serveur Les Naufragés a été remis à neuf : Paper 1.21.11, plugins à jour, anti-triche, protection contre le grief (CoreProtect) et chat vocal. Nouveau : les joueurs Bedrock (téléphone, tablette, console, Windows) peuvent enfin nous rejoindre. Adresse : naufragesmc.mine.fun (port 30603 sur Bedrock). Ton monde et tes constructions sont intacts. On se retrouve en jeu !",
    lien: "/#serveur",
    bouton: "Voir comment rejoindre"
  },
  {
    date: "2026-11-06",
    categorie: "site",
    epingle: true,
    titre: "Nouveau : Naufragés Studio, un logiciel de montage vidéo gratuit",
    texte: "Un vrai logiciel à installer sur ton ordinateur (Windows 10 et 11, Mac et Linux) pour monter tes vidéos YouTube et tes Shorts. Comme dans Premiere Pro ou Vegas Pro : timeline avec plusieurs pistes, outil Lame, fondus enchaînés en faisant chevaucher deux clips, textes tout prêts, transitions, zoom lent sur les photos, couleurs, ralenti, sous-titres calés sur ta voix off et export en MP4 (16:9, 9:16, carré). Gratuit, et tes fichiers restent sur ton ordinateur. Dis-nous ce que tu en penses sur le Discord !",
    image: "montage/img/studio-montage.jpg",
    lien: "montage/",
    bouton: "Télécharger Naufragés Studio"
  },
  {
    date: "2026-11-02",
    categorie: "site",
    epingle: true,
    titre: "Nouveau jeu : Ferrum et Fides, la démo 3D sur la première croisade",
    texte: "1096 : joue un Latin parti de Bouillon ou un Romain de Constantinople, et traverse la vraie carte de l'Europe jusqu'à Jérusalem. Combats en 3D où tu choisis la direction de tes coups, troupes et mercenaires historiques, batailles navales avec feu grégeois, villes à visiter, cours et intrigues, romance et choix qui changent l'histoire. Et les armes des légendes : Excalibur, Durandal, Mjöllnir, Kusanagi… C'est une démo : dis-nous ce que tu en penses sur le Discord !",
    lien: "croisade/",
    bouton: "Jouer à la démo"
  },
  {
    date: "2026-11-01",
    categorie: "site",
    epingle: true,
    titre: "Nouvelle vidéo : le top 5 des plus grands conquérants de l'histoire",
    texte: "Attila, Jules César, Napoléon, Alexandre le Grand et Gengis Khan : cinq destins qui ont redessiné la carte du monde. Découvre leur histoire, l'étendue de leurs empires sur un globe animé et leurs plus grandes batailles reconstituées en 3D, d'Alésia à Austerlitz. Qui mérite selon toi la première place ? Donne ton avis en commentaire sur YouTube ou sur notre Discord.",
    video: "videos/top5-conquerants.mp4",
    image: "videos/top5-conquerants.jpg",
    lien: "strategie/",
    bouton: "Mène tes propres batailles dans Imperium of Wars"
  },
  {
    date: "2026-10-30",
    categorie: "site",
    epingle: true,
    titre: "CLUTCH passe à 10 questions par jour !",
    texte: "Chaque jour, 10 rounds pour tout le monde : 1 question du jour puis 9 questions du facile au difficile, avec 2 minutes chrono et jusqu'à 1000 points par round. Nouveaux jeux : R6, Overwatch, Call of Duty, Apex, Brawl Stars… Partage ton score (8/10 ?) et enchaîne ensuite les parties libres.",
    video: "videos/clutch-10-rounds-trailer.mp4",
    image: "videos/clutch-10-rounds-trailer.jpg",
    lien: "esport/",
    bouton: "Jouer à CLUTCH"
  },
  {
    date: "2026-10-30",
    categorie: "appli",
    epingle: true,
    titre: "Mot Mystère : des indices plus simples et 3 niveaux",
    texte: "Choisis ton niveau (Mousse, Matelot ou Capitaine) et ouvre tes indices : une phrase, une lettre, une 2e lettre, ou 6 lettres en moins sur le clavier. Chaque mot trouvé débloque une page du Journal du naufragé. Et en plus, 30 parties libres par jour.",
    video: "videos/mot-mystere-indices-trailer.mp4",
    image: "videos/mot-mystere-indices-trailer.jpg",
    lien: "jouer/",
    bouton: "Jouer à Mot Mystère"
  },
  {
    date: "2026-10-28",
    categorie: "site",
    epingle: true,
    titre: "Nouveau jeu : CLUTCH, le mot du jour esport !",
    texte: "Une question esport par jour, la même pour tout le monde : LoL, CS2, Valorant, Dota 2, Fortnite, de la scène française à la Corée. La réponse est le mot à trouver, en 6 essais. Regarde le trailer, puis viens prouver que tu connais la scène.",
    video: "videos/clutch-trailer.mp4",
    image: "videos/clutch-trailer.jpg",
    lien: "esport/",
    bouton: "Jouer à CLUTCH"
  },
  {
    date: "2026-10-26",
    categorie: "site",
    epingle: true,
    titre: "Le trailer d'Imperium of Wars est sorti !",
    texte: "La vraie carte d'Europe, de 771 à 1700. Lève tes armées, assiège des villes et commande tes batailles en 3D et en temps réel. Un jeu de stratégie historique 100 % gratuit, directement dans ton navigateur.",
    video: "videos/imperium-trailer.mp4",
    image: "videos/imperium-trailer.jpg",
    lien: "strategie/",
    bouton: "Jouer à Imperium of Wars"
  },
  {
    date: "2026-10-25",
    categorie: "appli",
    epingle: true,
    titre: "Le trailer de Mot Mystère est sorti !",
    texte: "Un mot. Six essais. Le même pour tout le monde. Découvre le jeu en 27 secondes, puis partage la vidéo à tes amis et défie-les sur le mot du jour.",
    video: "videos/trailer.mp4",
    image: "videos/trailer.jpg",
    lien: "jouer/",
    bouton: "Jouer maintenant"
  },
  {
    date: "2026-10-25",
    categorie: "minecraft",
    epingle: true,
    titre: "Les Naufragés recrutent leur staff !",
    texte: "On cherche des joueurs motivés : Modo (veiller au respect des règles), Helper (aider et accueillir les nouveaux), Builder (spawns, events, décors), Dev (plugins, site et bot) et Animateur (events, faire vivre la commu). On attend que tu sois actif, respectueux, mature, à l'écoute, et que tu aies un peu de temps chaque semaine. Pour postuler : rejoins le Discord, va dans #recrutement et clique sur Postuler (ou tape /candidature). Le staff te répond en message privé.",
    lien: "staff/#recrutement",
    bouton: "Rejoindre le staff"
  },
  {
    date: "2026-10-25",
    categorie: "appli",
    epingle: true,
    titre: "On recherche des testeurs Android",
    texte: "L'appli Mot Mystère arrive bientôt sur Google Play. Avant la sortie, Google demande 12 testeurs pendant 14 jours. Tu as un téléphone Android ? Inscris-toi sur le Discord et joue avant tout le monde.",
    lien: "https://discord.gg/Xdkzj8bZnk",
    bouton: "Devenir testeur"
  },
  {
    date: "2026-10-25",
    categorie: "site",
    titre: "Nouveau site pour Les Naufragés",
    texte: "Le site déménage sur lesnaufrages.net avec une page d'actualités et des chiffres en direct : visites du site, membres du Discord et joueurs en ligne.",
    lien: "index.html#direct",
    bouton: "Voir les chiffres"
  },
  {
    date: "2026-10-25",
    categorie: "appli",
    titre: "Mot Mystère est jouable dans ton navigateur",
    texte: "Un mot de 5 lettres par jour, le même pour tout le monde, et 6 essais pour le trouver. Pas besoin d'installer quoi que ce soit : ça marche sur ordi et sur téléphone.",
    lien: "jouer/",
    bouton: "Jouer maintenant"
  },
  {
    date: "2026-10-25",
    categorie: "bot",
    titre: "Naufragés Bot débarque sur le Discord",
    texte: "Le bot rappelle le mot du jour, compte les points quand tu colles ta grille et affiche le top 10 avec /classement. Il ne connaît jamais le mot : zéro spoiler.",
    lien: "index.html#bot",
    bouton: "Découvrir le bot"
  },
  {
    date: "2026-10-25",
    categorie: "minecraft",
    titre: "Le serveur semi-factions vous attend",
    texte: "Claims, guerres de factions, économie avec métiers et quêtes, giveaways réguliers et un staff actif. Toutes les infos pour rejoindre sont sur le Discord.",
    lien: "https://discord.gg/Xdkzj8bZnk",
    bouton: "Rejoindre"
  },
  {
    date: "2026-10-25",
    categorie: "discord",
    titre: "Un seul lien pour rejoindre le Discord",
    texte: "Tous les liens du site et du jeu mènent maintenant vers la même invitation : discord.gg/Xdkzj8bZnk. Partage-la à tes amis !",
    lien: "https://discord.gg/Xdkzj8bZnk",
    bouton: "Ouvrir le Discord"
  }
];
