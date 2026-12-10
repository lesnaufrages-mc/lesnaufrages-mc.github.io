// Esport Wrapped 2026 : tout se passe sur l'appareil, rien n'est envoyé ni gardé.
'use strict';
const $ = (id) => document.getElementById(id);
const SITE = 'lesnaufrages.net/esport/wrapped/';
const TWITCH = 'https://www.twitch.tv/lordmattstark';

const TYPES = {
  analyste: { nom: "L'Analyste", emo: '📊', txt: 'Drafts, stats, compos : tu as tout vu avant les casteurs.' },
  hype: { nom: 'Le Hype Man', emo: '🔥', txt: "Chaque action est la play de l'année. Ta touche Maj est usée." },
  copium: { nom: 'Le Copium', emo: '😤', txt: '« L\'an prochain c\'est le bon. » Tu y crois. Toujours.' },
  coach: { nom: 'Le Coach de canapé', emo: '🛋️', txt: 'Tu aurais gagné cette finale. Évidemment.' },
  historien: { nom: "L'Historien", emo: '📜', txt: 'Tu cites des matchs de 2014 comme d\'autres citent des films.' },
  memeur: { nom: 'Le Mèmeur', emo: '🤡', txt: 'Une défaite ? Toi tu y vois surtout un mème.' },
  fidele: { nom: 'Le Fidèle', emo: '🛡️', txt: 'Une seule équipe, un seul maillot, même à 0-3.' },
  clutch: { nom: 'Le Clutch Master', emo: '🎯', txt: "Tu ne vis que pour les fins de match à 1 contre 5." },
};

const question = (p) => `Analyse mes posts publics sur X du compte ${p} pendant l'année 2026, seulement ceux qui parlent d'esport ou de jeux vidéo compétitifs (LoL, CS2, Valorant, Dota 2, Fortnite, Rocket League, etc.). Réponds UNIQUEMENT avec ce JSON, sans texte autour (mets null si tu ne sais pas) :
{"posts_esport": nombre de posts sur l'esport,
"jeu": "jeu esport dont je parle le plus",
"jeu_pct": pourcentage de mes posts esport sur ce jeu (nombre),
"equipe": "équipe esport que je soutiens ou cite le plus",
"joueur": "joueur pro que je cite le plus",
"moment": "moment esport de 2026 qui m'a le plus fait réagir, en une phrase courte",
"top_post": {"texte": "mon post esport le plus liké (texte exact, 200 caractères max)", "likes": nombre},
"mots": ["3 mots ou expressions que j'utilise le plus en parlant d'esport"],
"pote": "@compte avec qui j'échange le plus sur l'esport",
"type": "un seul de ces mots : ${Object.keys(TYPES).join(', ')}"}`;

// ---------- Formulaire ----------
const sel = $('m-type');
for (const [id, t] of Object.entries(TYPES)) sel.add(new Option(`${t.emo} ${t.nom}`, id));

function pseudo() {
  const v = $('pseudo').value.trim().replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 15);
  return v ? '@' + v : '';
}

function erreur(msg) { const e = $('erreur'); e.textContent = msg; e.classList.toggle('hide', !msg); }

$('copier').addEventListener('click', async () => {
  const p = pseudo();
  if (!p) { erreur("Écris d'abord ton pseudo X."); $('pseudo').focus(); return; }
  erreur('');
  const txt = question(p);
  try { await navigator.clipboard.writeText(txt); }
  catch {
    const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch {} t.remove();
  }
  $('copier').textContent = '✅ Copiée ! Colle-la dans Grok';
  setTimeout(() => { $('copier').textContent = '📋 Copier la question'; }, 4000);
});

// Stats CLUTCH déjà sur l'appareil (même clé que le jeu).
function clutch() {
  try {
    const s = JSON.parse(localStorage.getItem('mm-esport:v1'));
    if (!s || !s.stats) return null;
    const st = s.stats, l = s.libre || {};
    const joues = (st.joues || 0) + (l.joues || 0), gagnes = (st.gagnes || 0) + (l.gagnes || 0);
    return joues ? { joues, gagnes, serie: st.meilleure || 0, record: l.record || 0 } : null;
  } catch { return null; }
}
const C = clutch();
$('clutch-info').textContent = C
  ? `🎮 On a trouvé tes parties CLUTCH sur cet appareil (${C.joues} questions jouées) : elles seront dans ton Wrapped.`
  : '🎮 Joue à CLUTCH pour ajouter tes stats de quiz esport à ton Wrapped.';

// ---------- Lecture de la réponse de Grok ----------
const txt = (v, n) => (v == null || v === 'null' ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, n));
const num = (v) => { const n = Math.round(Number(String(v ?? '').replace(/[^\d.]/g, ''))); return Number.isFinite(n) && n > 0 ? n : 0; };

function lireGrok(brut) {
  const s = brut.replace(/```(json)?/gi, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

function donnees() {
  const brut = $('reponse').value.trim();
  let g = {};
  if (brut) {
    g = lireGrok(brut);
    if (!g) { erreur("Je n'arrive pas à lire la réponse. Colle toute la réponse de Grok (avec les accolades { }) ou remplis toi-même en dessous."); return null; }
  }
  const tp = g.top_post && typeof g.top_post === 'object' ? g.top_post : {};
  const type = String(g.type || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  const d = {
    pseudo: pseudo(),
    posts: num(g.posts_esport),
    jeu: txt(g.jeu, 30) || txt($('m-jeu').value, 30),
    jeuPct: Math.min(100, num(g.jeu_pct)),
    equipe: txt(g.equipe, 30) || txt($('m-equipe').value, 30),
    joueur: txt(g.joueur, 30) || txt($('m-joueur').value, 30),
    moment: txt(g.moment, 110) || txt($('m-moment').value, 80),
    top: txt(tp.texte, 200), likes: num(tp.likes),
    mots: (Array.isArray(g.mots) ? g.mots : []).map((m) => txt(m, 22)).filter(Boolean).slice(0, 3),
    pote: txt(g.pote, 20).replace(/[^@A-Za-z0-9_]/g, ''),
    type: TYPES[type] ? type : (brut ? '' : sel.value),
    streamer: txt($('t-streamer').value, 25).replace(/[^A-Za-z0-9_]/g, ''),
    heures: Math.min(9999, num($('t-heures').value)),
    clutch: C,
  };
  if (!d.type) d.type = d.equipe ? 'fidele' : 'hype';
  if (!d.jeu && !d.equipe && !d.joueur) { erreur('Il me faut au moins ton jeu, ton équipe ou ton joueur (réponse de Grok ou à remplir toi-même).'); return null; }
  erreur('');
  return d;
}

// ---------- Stories ----------
function el(tag, cls, texte) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texte != null) e.textContent = texte;
  return e;
}

function construire(d) {
  const S = [];
  const add = (bg, ...enfants) => S.push({ bg, enfants });
  const t = TYPES[d.type];
  add('bg6', el('p', 'k', d.pseudo || 'Ton année'), el('p', 'big', 'ESPORT WRAPPED 2026'), el('p', 'pt', 'On rembobine ton année esport. Prêt ?'));
  if (d.posts) add('bg1', el('p', 'k', "Cette année, tu as parlé d'esport"), el('p', 'big', `${d.posts} fois`), el('p', 'pt', d.posts > 200 ? "Ton fil, c'est une chaîne de cast." : 'Et chaque post comptait.'));
  if (d.jeu) add('bg2', el('p', 'k', 'Ton jeu n°1'), el('p', 'big', d.jeu), el('p', 'pt', d.jeuPct ? `${d.jeuPct} % de tes posts esport.` : 'Celui qui revient toujours.'));
  if (d.equipe) add('bg4', el('p', 'k', 'Ton équipe de cœur'), el('p', 'big', d.equipe), el('p', 'pt', 'Dans la victoire comme dans le 0-3.'));
  if (d.joueur) add('bg3', el('p', 'k', 'Le joueur que tu cites le plus'), el('p', 'big', d.joueur), el('p', 'pt', 'Il ne le sait pas, mais tu es son plus gros fan.'));
  if (d.moment) add('bg7', el('p', 'k', 'Ton moment de 2026'), el('p', 'mid', `« ${d.moment} »`));
  if (d.top) add('bg6', el('p', 'k', 'Ton post esport qui a fait le plus de bruit'), el('p', 'quote', d.top), el('p', 'pt', d.likes ? `❤️ ${d.likes.toLocaleString('fr-FR')} j'aime` : ''));
  if (d.mots.length) { const c = el('div', 'chips'); d.mots.forEach((m) => c.appendChild(el('span', '', m))); add('bg1', el('p', 'k', 'Tes mots de l\'année'), c); }
  if (d.pote) add('bg2', el('p', 'k', 'Ton binôme esport'), el('p', 'big', d.pote), el('p', 'pt', 'Celui avec qui tu refais tous les matchs.'));
  if (d.streamer || d.heures) add('bg5', el('p', 'k', 'Côté Twitch'), el('p', 'big', d.streamer || `${d.heures} h`),
    el('p', 'pt', d.streamer && d.heures ? `${d.heures} heures de stream esport. Respect.` : d.streamer ? 'Ton streamer de l\'année.' : 'de stream esport cette année.'));
  if (d.clutch) add('bg3', el('p', 'k', 'Sur CLUTCH'), el('p', 'big', `${d.clutch.gagnes}/${d.clutch.joues}`),
    el('p', 'pt', `questions esport trouvées${d.clutch.serie ? ` · meilleure série : ${d.clutch.serie} jours` : ''}${d.clutch.record ? ` · record : ${d.clutch.record} pts` : ''}`));
  add('bg4', el('p', 'k', 'Ton type de fan'), el('p', 'emo', t.emo), el('p', 'big', t.nom), el('p', 'pt', t.txt));
  S.push({ bg: 'bg6', fin: true });
  return S;
}

let LISTE = [], I = 0, minuteur = 0, D = null;
const DUREE = 6000;

function montrer(i) {
  I = Math.max(0, Math.min(LISTE.length - 1, i));
  clearTimeout(minuteur);
  const s = LISTE[I], slide = $('slide');
  slide.className = 'slide ' + s.bg;
  slide.replaceChildren(...(s.fin ? finale() : s.enfants));
  [...$('bars').children].forEach((b, k) => { b.className = k < I ? 'vu' : k === I ? 'on' : ''; });
  if (!s.fin) minuteur = setTimeout(() => montrer(I + 1), DUREE);
}

function finale() {
  const t = TYPES[D.type], r = el('div', 'recap');
  const ligne = (k, v) => { if (!v) return; const p = el('div'); p.appendChild(el('b', '', k)); p.appendChild(document.createTextNode(v)); r.appendChild(p); };
  ligne('JEU', D.jeu); ligne('ÉQUIPE', D.equipe); ligne('JOUEUR', D.joueur); ligne('TYPE DE FAN', `${t.emo} ${t.nom}`);
  if (D.streamer) ligne('TWITCH', D.streamer);
  const act = el('div', 's-act');
  const bx = el('a', 'btn cut', '𝕏 Partager mon Wrapped'); bx.href = lienX(); bx.target = '_blank'; bx.rel = 'noopener';
  const bi = el('button', 'btn ghost cut', '🖼️ Télécharger l\'image'); bi.onclick = image;
  const bt = el('a', 'btn twitch cut', '💜 Suivre nos lives esport sur Twitch'); bt.href = TWITCH; bt.target = '_blank'; bt.rel = 'noopener';
  const br = el('button', 'btn ghost cut', '↺ Revoir'); br.onclick = () => montrer(0);
  act.append(bx, bi, bt, br);
  return [el('p', 'k', D.pseudo || 'Esport Wrapped'), el('p', 'mid', 'Ton année esport 2026'), r, act];
}

function lienX() {
  const t = TYPES[D.type];
  const l = ['Mon Esport Wrapped 2026 🎮', ''];
  if (D.jeu) l.push(`🕹️ Jeu n°1 : ${D.jeu}`);
  if (D.equipe) l.push(`🛡️ Équipe : ${D.equipe}`);
  if (D.joueur) l.push(`⭐ Joueur : ${D.joueur}`);
  l.push(`${t.emo} Type de fan : ${t.nom}`, '', `Fais le tien 👉 ${SITE}`, '#EsportWrapped via @LNaufrages');
  return 'https://x.com/intent/post?text=' + encodeURIComponent(l.join('\n'));
}

// Image 1080x1350 à poster avec le tweet.
function image() {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), t = TYPES[D.type];
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#00e5ff'); g.addColorStop(.55, '#8b5cf6'); g.addColorStop(1, '#ff2e88');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(7,7,15,.82)'; x.fillRect(60, 60, W - 120, H - 120);
  x.textAlign = 'center'; x.fillStyle = '#fff';
  x.font = '900 70px Orbitron, sans-serif'; x.fillText('ESPORT WRAPPED', W / 2, 200);
  x.font = '900 46px Orbitron, sans-serif'; x.fillStyle = '#00e5ff'; x.fillText('2026', W / 2, 265);
  x.font = '700 40px Rajdhani, sans-serif'; x.fillStyle = '#8b8fb3'; x.fillText(D.pseudo || '', W / 2, 330);
  const lignes = [['JEU N°1', D.jeu], ['ÉQUIPE DE CŒUR', D.equipe], ['JOUEUR', D.joueur], ['TWITCH', D.streamer],
    ['CLUTCH', D.clutch ? `${D.clutch.gagnes}/${D.clutch.joues} trouvées` : '']].filter((l) => l[1]);
  let y = 430;
  x.textAlign = 'left';
  for (const [k, v] of lignes) {
    x.font = '900 26px Orbitron, sans-serif'; x.fillStyle = '#ff2e88'; x.fillText(k, 130, y);
    x.font = '700 58px Rajdhani, sans-serif'; x.fillStyle = '#fff'; x.fillText(couper(x, v, W - 260), 130, y + 60);
    y += 135;
  }
  x.textAlign = 'center';
  x.font = '90px sans-serif'; x.fillText(t.emo, W / 2, H - 290);
  x.font = '900 48px Orbitron, sans-serif'; x.fillStyle = '#fff'; x.fillText(t.nom.toUpperCase(), W / 2, H - 200);
  x.font = '700 34px Rajdhani, sans-serif'; x.fillStyle = '#00e5ff'; x.fillText(SITE + '  ·  @LNaufrages', W / 2, H - 110);
  c.toBlob(async (b) => {
    const f = new File([b], 'esport-wrapped-2026.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], text: '#EsportWrapped ' + SITE }); return; } catch {}
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, 'image/png');
}
function couper(x, s, max) { while (s.length > 1 && x.measureText(s).width > max) s = s.slice(0, -2) + '…'; return s; }

$('go').addEventListener('click', () => {
  D = donnees();
  if (!D) return;
  LISTE = construire(D);
  $('bars').replaceChildren(...LISTE.map(() => { const s = el('span'); s.style.setProperty('--d', DUREE + 'ms'); s.appendChild(el('b')); return s; }));
  $('form-zone').classList.add('hide'); $('stories').classList.remove('hide');
  montrer(0);
});
$('suiv').onclick = () => montrer(I + 1);
$('prec').onclick = () => montrer(I - 1);
$('fermer').onclick = () => { clearTimeout(minuteur); $('stories').classList.add('hide'); $('form-zone').classList.remove('hide'); };
document.addEventListener('keydown', (e) => {
  if ($('stories').classList.contains('hide')) return;
  if (e.key === 'ArrowRight' || e.key === ' ') montrer(I + 1);
  else if (e.key === 'ArrowLeft') montrer(I - 1);
  else if (e.key === 'Escape') $('fermer').click();
});
