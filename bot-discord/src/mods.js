import fs from 'node:fs';
import path from 'node:path';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Annonces automatiques des mods de lord (Nexus Mods + Steam Workshop).
// Toutes les 10 minutes, le bot regarde la liste de ses mods sur les deux sites :
//  - un mod qu'il n'a jamais vu = « Nouveau mod » ;
//  - Nexus : la version a changé = « Mise à jour » ;
//  - Steam : le fichier du mod a changé (pas juste la description) = « Mise à jour ».
// Les nouveaux mods sont trouvés tout seuls (par l'auteur), rien à ajouter à la main.
// Au tout premier passage, le bot retient ce qui existe déjà sans rien poster.

export const NEXUS_AUTEUR = process.env.NEXUS_AUTEUR_ID || '190406862'; // lordmattstark
export const STEAM_AUTEUR = process.env.STEAM_AUTEUR_ID || '76561199088583146';
const FICHIER = path.resolve('data', 'mods-vus.json');
const MAX_PAR_PASSAGE = 6; // garde-fou : jamais plus de 6 annonces d'un coup

export const JEUX = {
  crusaderkings3: 'Crusader Kings III',
  mountandblade2bannerlord: 'Mount & Blade II: Bannerlord',
  1158310: 'Crusader Kings III',
  261550: 'Mount & Blade II: Bannerlord',
};

const NEXUS = { nom: 'Nexus Mods', emoji: '🟠', couleur: 0xd98f40, bouton: 'Télécharger sur Nexus Mods' };
const STEAM = { nom: 'Steam Workshop', emoji: '🔵', couleur: 0x66c0f4, bouton: 'Voir sur le Steam Workshop' };

const UA = { 'user-agent': 'NaufragesBot/1.0 (+https://lesnaufrages.net)' };
const attendre = (url, opts = {}) => fetch(url, { ...opts, headers: { ...UA, ...(opts.headers ?? {}) }, signal: AbortSignal.timeout(20_000) });

// ---------- Nexus Mods (API publique GraphQL v2, sans clé) ----------
async function modsNexus() {
  const query = `{ mods(filter:{uploaderId:{value:"${NEXUS_AUTEUR}",op:EQUALS}}, count:100){ nodes{ modId name version summary pictureUrl createdAt updatedAt game{ domainName } } } }`;
  const r = await attendre('https://api.nexusmods.com/v2/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`Nexus ${r.status}`);
  const j = await r.json();
  const nodes = j?.data?.mods?.nodes;
  if (!Array.isArray(nodes)) throw new Error('Nexus : réponse inattendue');
  return nodes.filter((m) => m?.modId && m?.game?.domainName).map((m) => ({
    cle: `${m.game.domainName}:${m.modId}`,
    nom: m.name,
    version: String(m.version ?? ''),
    texte: m.summary ?? '',
    image: m.pictureUrl ?? null,
    jeu: JEUX[m.game.domainName] ?? m.game.domainName,
    lien: `https://www.nexusmods.com/${m.game.domainName}/mods/${m.modId}`,
  }));
}

// ---------- Steam Workshop (liste publique du profil + API publique, sans clé) ----------
async function idsSteamProfil() {
  const ids = new Set();
  for (let p = 1; p <= 5; p++) {
    const r = await attendre(`https://steamcommunity.com/profiles/${STEAM_AUTEUR}/myworkshopfiles/?numperpage=30&p=${p}`).catch(() => null);
    if (!r?.ok) break;
    const avant = ids.size;
    for (const m of (await r.text()).matchAll(/sharedfiles\/filedetails\/\?id=(\d+)/g)) ids.add(m[1]);
    if (ids.size - avant < 30) break; // dernière page
  }
  return [...ids];
}

async function detailsSteam(ids) {
  if (!ids.length) return [];
  const corps = new URLSearchParams({ itemcount: String(ids.length) });
  ids.forEach((id, n) => corps.set(`publishedfileids[${n}]`, id));
  const r = await attendre('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/', { method: 'POST', body: corps });
  if (!r.ok) throw new Error(`Steam ${r.status}`);
  const liste = (await r.json())?.response?.publishedfiledetails;
  if (!Array.isArray(liste)) throw new Error('Steam : réponse inattendue');
  return liste
    .filter((d) => d.result === 1 && d.creator === STEAM_AUTEUR && d.visibility === 0 && !d.banned)
    .map((d) => ({
      cle: d.publishedfileid,
      nom: d.title,
      fichier: String(d.hcontent_file ?? ''),
      texte: resumeBBCode(d.description ?? ''),
      image: d.preview_url || null,
      jeu: JEUX[d.consumer_app_id] ?? 'Steam',
      lien: `https://steamcommunity.com/sharedfiles/filedetails/?id=${d.publishedfileid}`,
    }));
}

// Première phrase utile d'une description Steam (sans les balises [h1], [b]...).
export function resumeBBCode(bb) {
  const lignes = String(bb).split('\n').map((l) => l.replace(/\[\/?[a-z0-9*]+(=[^\]]*)?\]/gi, '').trim()).filter(Boolean);
  const titre = /^\[h1\]/i.test(String(bb).trim()) ? 1 : 0;
  return (lignes.slice(titre).find((l) => l.length > 30) ?? lignes[0] ?? '').slice(0, 300);
}

// Dernière note de mise à jour Steam. Si la note empile les versions (« 1.7.1: ... 1.7.0: ... »),
// on ne garde que la plus récente.
export function derniereNote(html) {
  const m = /class="detailBox workshopAnnouncement[\s\S]*?<p id="\d+">([\s\S]*?)<\/p>/.exec(html);
  if (!m) return '';
  let t = m[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  const suite = /\s\d+(?:\.\d+)+\s?:\s/.exec(t.slice(1));
  if (/^\d+(?:\.\d+)+\s?:/.test(t) && suite) t = t.slice(0, suite.index + 1).trim();
  return t.slice(0, 1000);
}

async function noteSteam(id) {
  const r = await attendre(`https://steamcommunity.com/sharedfiles/filedetails/changelog/${id}`).catch(() => null);
  return r?.ok ? derniereNote(await r.text()) : '';
}

// ---------- Comparaison ----------
// vus = { nexus: { cle: version }, steam: { cle: fichier } } ou null au tout premier passage.
export function changements(nexus, steam, vus) {
  if (!vus) return [];
  const out = [];
  for (const m of nexus) {
    const avant = vus.nexus?.[m.cle];
    if (avant === undefined) out.push({ ...m, site: 'nexus', type: 'nouveau' });
    else if (m.version && avant !== m.version) out.push({ ...m, site: 'nexus', type: 'maj', ancienne: avant });
  }
  for (const m of steam) {
    const avant = vus.steam?.[m.cle];
    if (avant === undefined) out.push({ ...m, site: 'steam', type: 'nouveau' });
    else if (m.fichier && avant !== m.fichier) out.push({ ...m, site: 'steam', type: 'maj' });
  }
  return out;
}

// ---------- Message ----------
export function messageMod(m, roleId = null) {
  const s = m.site === 'nexus' ? NEXUS : STEAM;
  const nouveau = m.type === 'nouveau';
  const version = m.version || '';
  const embed = new EmbedBuilder()
    .setColor(s.couleur)
    .setAuthor({ name: `${nouveau ? '🆕 Nouveau mod' : '🔄 Mise à jour'} · ${s.nom}` })
    .setTitle(String(m.nom).slice(0, 256))
    .setURL(m.lien)
    .setDescription((nouveau
      ? `Disponible dès maintenant sur ${s.nom} pour **${m.jeu}**.`
      : `Une nouvelle version est disponible sur ${s.nom}.`)
      + (m.texte ? `\n\n${m.note ? '📝 ' : ''}${m.texte}` : ''))
    .addFields({ name: '🎮 Jeu', value: m.jeu, inline: true })
    .setFooter({ text: 'Les Naufragés · lesnaufrages.net' })
    .setTimestamp(new Date());
  if (version) embed.addFields({ name: '📦 Version', value: m.ancienne && m.ancienne !== m.version ? `${m.ancienne} → ${version}` : version, inline: true });
  if (m.image && /^https:\/\//.test(m.image)) embed.setImage(m.image);
  const boutons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(m.lien).setLabel(s.bouton),
  );
  return {
    content: roleId ? `<@&${roleId}>` : undefined,
    embeds: [embed],
    components: [boutons],
    allowedMentions: { roles: roleId ? [roleId] : [] },
  };
}

// ---------- Mémoire ----------
function lireVus() {
  try { return JSON.parse(fs.readFileSync(FICHIER, 'utf8')); } catch { return null; }
}
function ecrireVus(v) {
  fs.mkdirSync(path.dirname(FICHIER), { recursive: true });
  fs.writeFileSync(FICHIER, JSON.stringify(v, null, 2));
}

// ---------- Boucle ----------
let enCours = false;
export async function verifierMods(client, salonId, roleId = null) {
  if (!salonId || enCours) return;
  enCours = true;
  try {
    const vus = lireVus();
    // Chaque site est lu à part : si l'un est en panne, on garde l'ancien état pour lui.
    const nexus = await modsNexus().catch((e) => { console.error('Mods Nexus :', e.message); return null; });
    let steam = null;
    try {
      const ids = new Set([...(await idsSteamProfil()), ...Object.keys(vus?.steam ?? {})]);
      steam = await detailsSteam([...ids]);
    } catch (e) { console.error('Mods Steam :', e.message); }
    if (!nexus && !steam) return;

    const liste = changements(nexus ?? [], steam ?? [], vus);
    const salon = liste.length ? await client.channels.fetch(salonId).catch(() => null) : null;
    if (liste.length && !salon) return console.error('Salon des mods introuvable : vérifie SALON_MODS_ID.');

    const nouveauVus = { nexus: { ...(vus?.nexus ?? {}) }, steam: { ...(vus?.steam ?? {}) } };
    if (nexus) for (const m of nexus) nouveauVus.nexus[m.cle] = m.version;
    if (steam) for (const m of steam) nouveauVus.steam[m.cle] = m.fichier;

    for (const m of liste.slice(0, MAX_PAR_PASSAGE)) {
      if (m.site === 'steam' && m.type === 'maj') {
        const note = await noteSteam(m.cle);
        if (note) Object.assign(m, { texte: note, note: true });
      }
      await salon.send(messageMod(m, roleId)).catch((e) => console.error('Annonce mod :', e.message));
    }
    ecrireVus(nouveauVus);
    if (!vus) console.log(`Mods : ${nexus?.length ?? 0} Nexus + ${steam?.length ?? 0} Steam mémorisés (1er passage, rien posté).`);
  } catch (e) {
    console.error('Mods :', e.message);
  } finally {
    enCours = false;
  }
}

// Pour un aperçu : renvoie la liste actuelle (sans rien poster).
export async function listerMods() {
  const nexus = await modsNexus();
  const steam = await detailsSteam(await idsSteamProfil());
  return { nexus, steam };
}
export { noteSteam };
