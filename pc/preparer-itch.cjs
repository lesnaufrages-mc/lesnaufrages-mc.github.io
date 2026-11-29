// Prépare la version navigateur d'Imperium of Wars pour itch.io (jeu gratuit, Couronne à acheter).
// Lancement : « npm run itch » → pc/itch/imperium-of-wars-web.zip à envoyer sur itch.io
// (type « HTML », cocher « This file will be played in the browser »).
// Part de la version PC (preparer.cjs : sans pub, sans compteur, three.js inclus), puis :
// - pas de boutons Quitter / Installer, plein écran du navigateur ;
// - l'Édition Couronne reste verrouillée et le bouton d'achat ouvre la page itch.io de la version PC.
// Adresse de cette page : variable ITCH_COURONNE (sinon la page Couronne du site).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ICI = __dirname;
const APP = path.join(ICI, 'app');
const SORTIE = path.join(ICI, 'itch');
const WEB = path.join(SORTIE, 'web');
const SITE = 'https://lesnaufrages.net';
const COURONNE = process.env.ITCH_COURONNE || SITE + '/couronne/';

execFileSync(process.execPath, [path.join(ICI, 'preparer.cjs')], { stdio: 'inherit' });

fs.rmSync(SORTIE, { recursive: true, force: true });
fs.cpSync(APP, WEB, { recursive: true });
fs.rmSync(path.join(WEB, 'pc.js'));

function remplacer(fichier, regles) {
  const p = path.join(WEB, fichier);
  let txt = fs.readFileSync(p, 'utf8');
  for (const [avant, apres, nom] of regles) {
    if (!txt.includes(avant)) throw new Error(`preparer-itch.cjs : « ${nom} » introuvable dans ${fichier}.`);
    txt = txt.split(avant).join(apres);
  }
  fs.writeFileSync(p, txt);
}

remplacer('index.html', [
  ['<script src="pc.js"></script>', '<script src="itch.js"></script>', 'script PC'],
  ['<a href="#" id="bPleinEcran">⛶ Plein écran (F11)</a> · <a href="#" id="bQuitter">✖ Quitter</a>',
    '<a href="#" id="bPleinEcran">⛶ Plein écran</a> · <a href="' + SITE + '" target="_blank" rel="noopener">lesnaufrages.net</a>', 'boutons PC']
]);

remplacer('couronne-ui.js', [
  [`var PAGE = '${SITE}/couronne/';`, `var PAGE = '${COURONNE}';`, 'page de l\'Édition Couronne'],
  ['Un seul achat, pour toujours, lié à ton compte du site.', 'Un seul achat : la version PC complète (Windows), Couronne incluse, à garder pour toujours.', 'texte boutique'],
  ['<a class="btn or" href="\' + PAGE + \'">', '<a class="btn or" href="\' + PAGE + \'" target="_blank" rel="noopener">', 'bouton acheter'],
  ['\'<a class="btn" href="\' + PAGE + \'#deja">J\\\'ai déjà l\\\'édition : me connecter</a>\' +\n', '', 'bouton me connecter']
]);

remplacer('jeu.js', [
  ["'Oui ! Toute la campagne et les batailles en 3D marchent hors ligne. Touche F11 pour passer en plein écran.'",
    "'Oui, avec la version PC (Windows) : toute la campagne et les batailles en 3D marchent hors ligne, et elle contient l\\'Édition Couronne.'", 'FAQ hors ligne']
]);

fs.writeFileSync(path.join(WEB, 'itch.js'), `// Réglages de la version itch.io (ajoutés par preparer-itch.cjs).
(function () {
  function $(id) { return document.getElementById(id); }
  document.addEventListener('DOMContentLoaded', function () {
    var inst = $('bInstaller');
    if (inst) inst.style.display = 'none';
    var pe = $('bPleinEcran');
    if (pe) pe.onclick = function (e) {
      e.preventDefault();
      var d = document.documentElement;
      if (document.fullscreenElement) document.exitFullscreen();
      else if (d.requestFullscreen) d.requestFullscreen();
    };
  });
})();
`);

const zip = path.join(SORTIE, 'imperium-of-wars-web.zip');
execFileSync('zip', ['-qr', zip, '.'], { cwd: WEB });
console.log('Version itch.io prête : ' + zip + ' (achat Couronne → ' + COURONNE + ')');
