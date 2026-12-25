import fs from 'node:fs';
import path from 'node:path';
import {
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, ModalBuilder, TextInputBuilder,
  TextInputStyle, Events,
} from 'discord.js';

// ============================================================================
// Assistance dans les tickets de Ticket Tool
// Les tickets sont ouverts avec Ticket Tool, déjà présent sur le Discord.
// Naufragés Bot intervient UNIQUEMENT dans ces tickets : dès que Ticket Tool
// poste son message d'accueil dans un salon tout neuf, le bot propose cinq
// boutons (bug d'un mod, bug d'un jeu, serveur Minecraft, recrutement, autre).
// Chaque type a son court formulaire et sa réponse adaptée. Un bug est marqué
// prioritaire (préfixe 🔴) et l'équipe technique est prévenue (rôle mentionné,
// jamais @everyone). Le rôle 🔥・Staff, réglé dans Ticket Tool, voit tous les tickets.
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
    .setTitle('🛠️ Votre demande · Your request')
    .setDescription(
      'Pour que la bonne personne vous réponde rapidement, choisissez le type de votre demande ci-dessous. '
      + 'Un court formulaire nous donnera ensuite les informations utiles.\n\n'
      + '🧩 **Bug d\'un mod** ou 🎮 **bug d\'un jeu** : traités en priorité\n'
      + '⛏️ **Serveur Minecraft** : grade, achat, problème en jeu\n'
      + '📨 **Recrutement** : rejoindre l\'équipe\n'
      + '💬 **Autre demande**\n\n'
      + '*So that the right person can help you quickly, please pick your request type below. '
      + 'A short form will then give us the details we need. Bug reports for our mods and games are handled first.*',
    )
    .setFooter({ text: 'Les Naufragés · lesnaufrages.net' });
  const boutons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('tkb:mod').setLabel('Bug d\'un mod · Mod bug').setEmoji('🧩').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('tkb:jeu').setLabel('Bug d\'un jeu · Game bug').setEmoji('🎮').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('tkb:serveur').setLabel('Serveur Minecraft').setEmoji('⛏️').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('tkb:recrutement').setLabel('Recrutement · Staff').setEmoji('📨').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('tkb:autre').setLabel('Autre · Other').setEmoji('💬').setStyle(ButtonStyle.Secondary),
  );
  return { embeds: [embed], components: [boutons] };
}

// Formulaires « Serveur Minecraft » et « Recrutement »
export function formulaireAutre(type) {
  const champ = (id, label, style, requis, placeholder, max) => new ActionRowBuilder().addComponents(
    new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setRequired(requis)
      .setPlaceholder(placeholder).setMaxLength(max),
  );
  if (type === 'serveur') {
    return new ModalBuilder().setCustomId('tkb:form:serveur').setTitle('Serveur Minecraft')
      .addComponents(
        champ('pseudo', 'Pseudo en jeu · In-game name', TextInputStyle.Short, true, 'Ex. Steve_42', 40),
        champ('edition', 'Édition · Edition', TextInputStyle.Short, true, 'Java ou Bedrock · Java or Bedrock', 40),
        champ('sujet', 'Sujet · Topic', TextInputStyle.Short, true, 'Grade, achat, bug en jeu… · Rank, purchase, in-game bug…', 100),
        champ('details', 'Détails · Details', TextInputStyle.Paragraph, true,
          'Ce qui s\'est passé, où et quand. · What happened, where and when.', 1500),
      );
  }
  return new ModalBuilder().setCustomId('tkb:form:recrutement').setTitle('Recrutement · Recruitment')
    .addComponents(
      champ('poste', 'Poste visé · Role applied for', TextInputStyle.Short, true, 'Modo, Helper, Builder, Dev, Animateur…', 60),
      champ('age', 'Âge · Age', TextInputStyle.Short, true, 'Ex. 19', 3),
      champ('dispo', 'Disponibilités · Availability', TextInputStyle.Short, true, 'Ex. soirs et week-ends · evenings and weekends', 100),
      champ('experience', 'Expérience · Experience', TextInputStyle.Paragraph, true,
        'Postes occupés, compétences… · Previous roles, skills…', 1000),
      champ('motivation', 'Motivation', TextInputStyle.Paragraph, true,
        'Pourquoi nous rejoindre ? · Why join the team?', 1000),
    );
}

export function messageServeur({ pseudo, edition, sujet, details, auteurId }) {
  const achat = /achat|grade|tebex|paiement|payé|paye|purchase|rank|payment|vip|matelot|corsaire|amiral/i.test(`${sujet} ${details}`);
  const recap = new EmbedBuilder()
    .setColor(BLEU)
    .setTitle('⛏️ Demande serveur Minecraft · Minecraft server request')
    .addFields(
      { name: 'Pseudo · Name', value: pseudo.slice(0, 1024), inline: true },
      { name: 'Édition · Edition', value: edition.slice(0, 1024), inline: true },
      { name: 'Sujet · Topic', value: sujet.slice(0, 1024), inline: true },
      { name: 'Détails · Details', value: details.slice(0, 1024) },
    )
    .setTimestamp(new Date());
  const aide = new EmbedBuilder()
    .setColor(BLEU)
    .setTitle('✅ Merci, votre demande est enregistrée · Thank you, your request is logged')
    .setDescription(
      'Un membre de l\'équipe du serveur vous répondra ici dès que possible.'
      + (achat
        ? ' Pour un grade ou un achat, gardez à portée de main votre numéro de transaction Tebex et l\'adresse e-mail utilisée lors du paiement ; ne publiez pas ces informations ici, nous vous les demanderons en privé si nécessaire.'
        : ' Une capture d\'écran ou une courte vidéo nous aide beaucoup ; vous pouvez l\'ajouter directement dans ce salon.')
      + '\n\n*A server team member will reply here as soon as possible.'
      + (achat
        ? ' For a rank or a purchase, keep your Tebex transaction number and the e-mail address used for payment at hand; please do not post them here, we will ask privately if needed.*'
        : ' A screenshot or a short video helps a lot; you can add it right here.*'),
    );
  return { content: `<@${auteurId}>`, embeds: [recap, aide], allowedMentions: { users: [auteurId] } };
}

export function messageRecrutement({ poste, age, dispo, experience, motivation, auteurId }) {
  const recap = new EmbedBuilder()
    .setColor(BLEU)
    .setTitle('📨 Candidature · Application')
    .addFields(
      { name: 'Poste · Role', value: poste.slice(0, 1024), inline: true },
      { name: 'Âge · Age', value: age.slice(0, 1024), inline: true },
      { name: 'Disponibilités · Availability', value: dispo.slice(0, 1024), inline: true },
      { name: 'Expérience · Experience', value: experience.slice(0, 1024) },
      { name: 'Motivation', value: motivation.slice(0, 1024) },
    )
    .setTimestamp(new Date());
  const aide = new EmbedBuilder()
    .setColor(BLEU)
    .setTitle('✅ Merci pour votre candidature · Thank you for applying')
    .setDescription(
      'Les responsables du recrutement étudient chaque candidature avec attention et vous répondront ici. '
      + 'Si votre profil correspond, un court entretien vocal pourra vous être proposé. Merci de ne pas relancer l\'équipe en message privé.\n\n'
      + '*Our recruitment leads review every application carefully and will reply here. '
      + 'If your profile is a match, a short voice interview may be offered. Please do not chase the team by private message.*',
    );
  return { content: `<@${auteurId}>`, embeds: [recap, aide], allowedMentions: { users: [auteurId] } };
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
      await i.reply({ content: 'Une demande a déjà été envoyée dans ce ticket. · A request has already been sent in this ticket.', flags: MessageFlags.Ephemeral });
      return true;
    }
    if (id === 'tkb:mod' || id === 'tkb:jeu') {
      await i.showModal(formulaire(id.slice(4)));
      return true;
    }
    if (id === 'tkb:serveur' || id === 'tkb:recrutement') {
      await i.showModal(formulaireAutre(id.slice(4)));
      return true;
    }
    if (id === 'tkb:autre') {
      maj(i.channelId, { etat: 'autre' });
      await i.update({ components: [] });
      await i.channel.send({ embeds: [messageAutre()] });
      return true;
    }
  }
  if (i.isModalSubmit() && (id === 'tkb:form:serveur' || id === 'tkb:form:recrutement')) {
    const v = (c) => i.fields.getTextInputValue(c)?.trim() || '';
    const type = id.split(':')[2];
    const msg = type === 'serveur'
      ? messageServeur({ pseudo: v('pseudo'), edition: v('edition'), sujet: v('sujet'), details: v('details'), auteurId: i.user.id })
      : messageRecrutement({ poste: v('poste'), age: v('age'), dispo: v('dispo'), experience: v('experience'), motivation: v('motivation'), auteurId: i.user.id });
    maj(i.channelId, { etat: 'rapport', type, auteur: i.user.id, rapport: Date.now() });
    await i.deferUpdate();
    await i.message?.edit({ components: [] }).catch(() => {});
    const envoye = await i.channel.send(msg);
    await envoye.pin().catch(() => {});
    return true;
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
