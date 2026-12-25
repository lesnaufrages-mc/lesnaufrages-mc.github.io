import fs from 'node:fs';
import path from 'node:path';
import {
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, ModalBuilder, TextInputBuilder,
  TextInputStyle, Events,
} from 'discord.js';

// ============================================================================
// Assistance technique dans les tickets de Ticket Tool (bugs des mods et des jeux)
// Les tickets sont ouverts avec Ticket Tool, déjà présent sur le Discord.
// Naufragés Bot intervient UNIQUEMENT dans ces tickets : dès que Ticket Tool
// poste son message d'accueil dans un salon tout neuf, le bot propose trois
// boutons (bug d'un mod, bug d'un jeu, autre demande). Pour un bug, un court
// formulaire recueille les informations utiles, le bot répond avec un récapitulatif
// et les vérifications adaptées au jeu, marque le ticket comme prioritaire et
// prévient l'équipe technique (rôle mentionné, jamais @everyone).
// Textes en français puis en anglais : les joueurs des mods viennent de Nexus et Steam.
// ============================================================================

// Bot officiel Ticket Tool (Ticket Tool#4843). D'autres identifiants (version premium,
// bot personnalisé) peuvent être ajoutés dans TICKET_TOOL_IDS, séparés par des virgules.
export const IDS_TICKET_TOOL = ['557628352828014614', ...(process.env.TICKET_TOOL_IDS || '').split(',').map((x) => x.trim()).filter(Boolean)];
// Rôles prévenus pour un bug (par nom, sans tenir compte des emojis). Réglable : TICKET_ROLES=Dev,Helper
const ROLES_EQUIPE = (process.env.TICKET_ROLES || 'Dev').split(',').map((x) => x.trim()).filter(Boolean);
const AGE_MAX_SALON = 15 * 60_000; // on ne répond que dans un ticket ouvert il y a moins de 15 min
const BLEU = 0x2b6cb0;
const ROUGE = 0xc53030;
const GRIS = 0x718096;

// --- Sauvegarde : data/tickets-bugs.json (tickets déjà pris en charge) ---
const F_DATA = path.resolve('data', 'tickets-bugs.json');
function lire() {
  try { return JSON.parse(fs.readFileSync(F_DATA, 'utf8')); } catch { return {}; }
}
function ecrire(d) {
  const limite = Date.now() - 90 * 86_400_000; // on oublie les tickets de plus de 90 jours
  for (const [id, t] of Object.entries(d)) if ((t.ouvert ?? 0) < limite) delete d[id];
  fs.mkdirSync(path.dirname(F_DATA), { recursive: true });
  fs.writeFileSync(F_DATA, JSON.stringify(d, null, 2));
}
function maj(salonId, champs) {
  const d = lire();
  d[salonId] = { ...(d[salonId] ?? {}), ...champs };
  ecrire(d);
  return d[salonId];
}

// --- Reconnaître un ticket de Ticket Tool ---
export function estTicketTool(auteur) {
  if (!auteur?.bot) return false;
  return IDS_TICKET_TOOL.includes(auteur.id) || /ticket\s*tool/i.test(auteur.username ?? '');
}
export function doitAccueillir({ auteur, salonCree, maintenant = Date.now(), dejaVu = false }) {
  return estTicketTool(auteur) && !dejaVu && typeof salonCree === 'number' && maintenant - salonCree < AGE_MAX_SALON;
}

// --- Conseils selon le jeu cité dans le formulaire ---
const CONSEILS = [
  {
    cle: 'bannerlord',
    jeu: /bannerlord|m(ou)?nt\s*(&|and|et)?\s*blade|\bm&b\b|\bmb2\b|calradia/i,
    mods: /amor\s*et\s*imperium|legio\s*prodita|custodes|praeda/i,
    titre: 'Mount & Blade II: Bannerlord',
    fr: [
      'Ordre de chargement : si vous les utilisez, placez Harmony, ButterLib, UIExtenderEx et MCM en premier, puis nos mods.',
      'Vérifiez l\'intégrité des fichiers du jeu sur Steam (Propriétés › Fichiers installés).',
      'Installation manuelle : clic droit sur les fichiers .dll › Propriétés › cochez « Débloquer ».',
      'Testez avec nos mods seuls pour savoir si un autre mod est en cause.',
      'En cas de plantage, joignez le rapport de Better Exception Window ou le dossier de crash.',
    ],
    en: [
      'Load order: if you use them, put Harmony, ButterLib, UIExtenderEx and MCM first, then our mods.',
      'Verify the game files on Steam (Properties › Installed Files).',
      'Manual install: right-click the .dll files › Properties › tick "Unblock".',
      'Try with only our mods enabled to rule out a conflict.',
      'If the game crashes, attach the Better Exception Window report or the crash folder.',
    ],
  },
  {
    cle: 'ck3',
    jeu: /\bck\s*3\b|crusader\s*kings/i,
    mods: /royal\s*concubines|holy\s*conquest|old\s*gods|ritus|sacred\s*architecture|realms\s*in\s*exile|\bagot\b/i,
    titre: 'Crusader Kings III',
    fr: [
      'Indiquez la version exacte du jeu (menu principal, en bas à gauche).',
      'Joignez le fichier error.log : Documents\\Paradox Interactive\\Crusader Kings III\\logs\\error.log.',
      'Testez dans une liste de lecture contenant seulement notre mod.',
      'Précisez si vous jouez sur une partie existante ou nouvelle, et avec quels autres mods.',
    ],
    en: [
      'Tell us the exact game version (bottom left of the main menu).',
      'Attach error.log: Documents\\Paradox Interactive\\Crusader Kings III\\logs\\error.log.',
      'Try a playset that contains only our mod.',
      'Let us know whether it is a new or existing save, and which other mods you use.',
    ],
  },
  {
    cle: 'minecraft',
    jeu: /minecraft|\bmc\b|naufragesmc|bedrock|\bjava\b/i,
    mods: /(?!)/, // aucun mod Minecraft
    titre: 'Serveur Minecraft',
    fr: [
      'Précisez votre édition (Java ou Bedrock) et votre pseudo en jeu.',
      'Indiquez l\'endroit (coordonnées F3) et l\'heure approximative du problème.',
      'Une capture d\'écran ou une courte vidéo nous aide beaucoup.',
    ],
    en: [
      'Tell us your edition (Java or Bedrock) and your in-game name.',
      'Give the location (F3 coordinates) and the approximate time of the issue.',
      'A screenshot or a short video helps a lot.',
    ],
  },
  {
    cle: 'web',
    jeu: /imperium\s*of\s*wars|ferrum|mot\s*myst[eè]re|clutch|sylvae|lesnaufrages/i,
    mods: /imperium|navigateur|browser|\bsite\b/i,
    titre: 'Jeux des Naufragés (site et PC)',
    fr: [
      'Précisez l\'appareil, le système et le navigateur (ou la version PC/Steam).',
      'Rechargez la page sans cache (Ctrl + F5) ; pour l\'application installée, fermez-la puis rouvrez-la.',
      'Si possible, joignez une capture d\'écran et les erreurs de la console (touche F12).',
    ],
    en: [
      'Tell us your device, system and browser (or the PC/Steam version).',
      'Reload the page without cache (Ctrl + F5); for the installed app, close and reopen it.',
      'If you can, attach a screenshot and any console errors (F12 key).',
    ],
  },
];
const CONSEIL_GENERAL = {
  cle: 'general',
  titre: 'Informations utiles',
  fr: [
    'Joignez une capture d\'écran, une vidéo ou le journal d\'erreurs si vous l\'avez.',
    'Précisez la version du jeu et celle du mod.',
  ],
  en: [
    'Attach a screenshot, a video or the error log if you have one.',
    'Tell us the game version and the mod version.',
  ],
};
// Le nom du jeu compte d'abord (« CK3, Legio Invicta » = CK3), puis le nom d'un mod, puis le reste du texte.
export function choisirConseil(quoi, reste = '') {
  const t = [String(quoi ?? ''), String(reste ?? '')];
  for (const texte of t) {
    for (const cle of ['jeu', 'mods']) {
      const c = CONSEILS.find((x) => x[cle].test(texte));
      if (c) return c;
    }
  }
  return CONSEIL_GENERAL;
}

// --- Messages ---
export function messageAccueil() {
  const embed = new EmbedBuilder()
    .setColor(BLEU)
    .setTitle('🛠️ Assistance technique · Technical support')
    .setDescription(
      'Bonjour et merci de nous contacter. Ce ticket est traité en priorité s\'il concerne un **bug d\'un de nos mods ou de nos jeux**. '
      + 'Choisissez le type de demande ci-dessous : un court formulaire nous donnera les informations nécessaires pour vous aider rapidement.\n\n'
      + '*Hello and thank you for reaching out. Bug reports for **our mods and games** are handled first. '
      + 'Please pick your request type below: a short form will give us what we need to help you quickly.*',
    )
    .setFooter({ text: 'Les Naufragés · lesnaufrages.net' });
  const boutons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('tkb:mod').setLabel('Bug d\'un mod · Mod bug').setEmoji('🧩').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('tkb:jeu').setLabel('Bug d\'un jeu · Game bug').setEmoji('🎮').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('tkb:autre').setLabel('Autre demande · Other').setStyle(ButtonStyle.Secondary),
  );
  return { embeds: [embed], components: [boutons] };
}

export function formulaire(type) {
  const champ = (id, label, style, requis, placeholder, max) => new ActionRowBuilder().addComponents(
    new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setRequired(requis)
      .setPlaceholder(placeholder).setMaxLength(max),
  );
  const mod = type === 'mod';
  return new ModalBuilder()
    .setCustomId(`tkb:form:${type}`)
    .setTitle(mod ? 'Bug d\'un mod · Mod bug' : 'Bug d\'un jeu · Game bug')
    .addComponents(
      champ('quoi', mod ? 'Jeu et mod · Game and mod' : 'Jeu concerné · Game', TextInputStyle.Short, true,
        mod ? 'Ex. Bannerlord, Amor et Imperium' : 'Ex. Imperium of Wars, Ferrum et Fides', 100),
      champ('version', mod ? 'Versions du jeu et du mod · Versions' : 'Version ou appareil · Version or device', TextInputStyle.Short, true,
        mod ? 'Ex. jeu 1.2.12, mod 1.9.2' : 'Ex. Steam 1.4, Chrome sur Android', 100),
      champ('probleme', 'Que se passe-t-il ? · What happens?', TextInputStyle.Paragraph, true,
        'Décrivez le problème et le message d\'erreur éventuel. · Describe the issue and any error message.', 1500),
      champ('etapes', 'Comment le reproduire ? · Steps to reproduce', TextInputStyle.Paragraph, false,
        '1. … 2. … 3. …', 1000),
      champ('autres', mod ? 'Autres mods actifs · Other active mods' : 'Autres informations · Other details', TextInputStyle.Paragraph, false,
        mod ? 'Liste ou nombre de mods, ordre de chargement… · Mod list, load order…' : 'Tout ce qui peut nous aider. · Anything that may help.', 1000),
    );
}

const puces = (lignes) => lignes.map((l) => `• ${l}`).join('\n');
export function messageRecap({ type, quoi, version, probleme, etapes, autres, auteurId, roleIds = [] }) {
  const conseil = choisirConseil(quoi, `${probleme} ${autres ?? ''}`);
  const champs = [
    { name: type === 'mod' ? 'Jeu et mod · Game and mod' : 'Jeu · Game', value: quoi.slice(0, 1024), inline: true },
    { name: 'Version', value: version.slice(0, 1024), inline: true },
    { name: 'Priorité · Priority', value: '🔴 Haute · High', inline: true },
    { name: 'Problème · Issue', value: probleme.slice(0, 1024) },
  ];
  if (etapes) champs.push({ name: 'Étapes · Steps', value: etapes.slice(0, 1024) });
  if (autres) champs.push({ name: type === 'mod' ? 'Autres mods · Other mods' : 'Autres informations · Other details', value: autres.slice(0, 1024) });
  const recap = new EmbedBuilder()
    .setColor(ROUGE)
    .setTitle(`🐞 Rapport de bug · Bug report (${type === 'mod' ? 'mod' : 'jeu · game'})`)
    .addFields(champs)
    .setFooter({ text: 'Ticket prioritaire · Priority ticket' })
    .setTimestamp(new Date());
  const aide = new EmbedBuilder()
    .setColor(BLEU)
    .setTitle(`✅ Merci, votre rapport est enregistré · Thank you, your report is logged`)
    .setDescription(
      'Notre équipe technique a été prévenue et vous répondra ici dès que possible. '
      + 'En attendant, ces vérifications règlent souvent le problème :\n\n'
      + `**${conseil.titre}**\n${puces(conseil.fr)}\n\n`
      + '*Our technical team has been notified and will reply here as soon as possible. '
      + 'In the meantime, these checks often solve the issue:*\n\n'
      + `*${puces(conseil.en)}*\n\n`
      + 'Vous pouvez ajouter des captures ou des fichiers directement dans ce salon. · *You can add screenshots or files right here.*',
    );
  const mentions = roleIds.map((r) => `<@&${r}>`).join(' ');
  return {
    content: `<@${auteurId}>${mentions ? ` · ${mentions}` : ''}`,
    embeds: [recap, aide],
    allowedMentions: { users: [auteurId], roles: roleIds },
    conseil: conseil.cle,
  };
}

export function messageAutre() {
  return new EmbedBuilder()
    .setColor(GRIS)
    .setDescription(
      'Merci pour votre message. Ces tickets sont réservés en priorité aux bugs de nos mods et de nos jeux, '
      + 'mais un membre de l\'équipe prendra connaissance de votre demande et vous répondra ici.\n\n'
      + '*Thank you for your message. These tickets are mainly for bugs in our mods and games, '
      + 'but a team member will read your request and reply here.*',
    );
}

// --- Rôles de l'équipe à prévenir (trouvés par nom, emojis ignorés) ---
const nomSimple = (n) => n.normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, '').trim().toLowerCase();
function rolesEquipe(guild) {
  const voulus = ROLES_EQUIPE.map(nomSimple);
  return [...guild.roles.cache.values()].filter((r) => voulus.includes(nomSimple(r.name)) && !r.managed).map((r) => r.id);
}

// --- Branchement ---
export function brancherTicketsBugs(client) {
  client.on(Events.MessageCreate, async (message) => {
    try {
      if (!message.guild || !message.author?.bot) return;
      const d = lire();
      if (!doitAccueillir({ auteur: message.author, salonCree: message.channel?.createdTimestamp, dejaVu: Boolean(d[message.channelId]) })) return;
      maj(message.channelId, { ouvert: Date.now(), etat: 'accueil' });
      await message.channel.send(messageAccueil());
    } catch (e) { console.error('Tickets bugs :', e.message); }
  });
}

export async function interactionTicketsBugs(i) {
  const id = i.customId ?? '';
  if (!id.startsWith('tkb:')) return false;
  const ticket = lire()[i.channelId];
  if (!ticket) {
    await i.reply({ content: 'Ce bouton n\'est plus actif. · This button is no longer active.', flags: MessageFlags.Ephemeral });
    return true;
  }
  if (i.isButton()) {
    if (ticket.etat === 'rapport') {
      await i.reply({ content: 'Un rapport a déjà été envoyé dans ce ticket. · A report has already been sent in this ticket.', flags: MessageFlags.Ephemeral });
      return true;
    }
    if (id === 'tkb:mod' || id === 'tkb:jeu') {
      await i.showModal(formulaire(id.slice(4)));
      return true;
    }
    if (id === 'tkb:autre') {
      maj(i.channelId, { etat: 'autre' });
      await i.update({ components: [] });
      await i.channel.send({ embeds: [messageAutre()] });
      return true;
    }
  }
  if (i.isModalSubmit() && id.startsWith('tkb:form:')) {
    const type = id.split(':')[2] === 'mod' ? 'mod' : 'jeu';
    const v = (c) => i.fields.getTextInputValue(c)?.trim() || '';
    const msg = messageRecap({
      type, quoi: v('quoi'), version: v('version'), probleme: v('probleme'), etapes: v('etapes'), autres: v('autres'),
      auteurId: i.user.id, roleIds: rolesEquipe(i.guild),
    });
    maj(i.channelId, { etat: 'rapport', type, conseil: msg.conseil, auteur: i.user.id, rapport: Date.now() });
    await i.deferUpdate();
    await i.message?.edit({ components: [] }).catch(() => {});
    const envoye = await i.channel.send({ content: msg.content, embeds: msg.embeds, allowedMentions: msg.allowedMentions });
    await envoye.pin().catch(() => {});
    // Ticket prioritaire : préfixe « 🔴 » sur le nom du salon (le reste du nom donné par Ticket Tool est conservé).
    if (!i.channel.name.startsWith('🔴')) await i.channel.setName(`🔴${i.channel.name}`.slice(0, 100), 'Bug signalé : ticket prioritaire').catch(() => {});
    return true;
  }
  return false;
}
