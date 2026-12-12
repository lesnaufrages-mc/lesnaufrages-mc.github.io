import test from 'node:test';
import assert from 'node:assert/strict';
import { changements, derniereNote, resumeBBCode, messageMod } from '../src/mods.js';

const nx = [{ cle: 'crusaderkings3:433', nom: 'A', version: '1.0.5' }, { cle: 'crusaderkings3:999', nom: 'B', version: '1.0.0' }];
const st = [{ cle: '111', nom: 'C', fichier: 'f2' }];

test('1er passage : rien', () => assert.deepEqual(changements(nx, st, null), []));
test('nouveau + maj', () => {
  const c = changements(nx, st, { nexus: { 'crusaderkings3:433': '1.0.4' }, steam: { 111: 'f1' } });
  assert.deepEqual(c.map((x) => `${x.site}:${x.type}:${x.cle}`), ['nexus:maj:crusaderkings3:433', 'nexus:nouveau:crusaderkings3:999', 'steam:maj:111']);
  assert.equal(c[0].ancienne, '1.0.4');
});
test('rien de changé', () => assert.equal(changements(nx, st, { nexus: { 'crusaderkings3:433': '1.0.5', 'crusaderkings3:999': '1.0.0' }, steam: { 111: 'f2' } }).length, 0));
test('note Steam : seulement la dernière version', () => {
  const html = '<div class="detailBox workshopAnnouncement noFooter"><p id="1">1.7.1: room for 50 wives. 1.7.0: garrisons &amp; offers.</p>';
  assert.equal(derniereNote(html), '1.7.1: room for 50 wives.');
  assert.equal(derniereNote('<div class="detailBox workshopAnnouncement x"><p id="2">Fixed a bug.</p>'), 'Fixed a bug.');
});
test('résumé BBCode', () => assert.equal(resumeBBCode('[h1]TITRE[/h1]\nMarriage, romance, a full [b]cheat[/b] menu and more.'), 'Marriage, romance, a full cheat menu and more.'));
test('message : mention du rôle, jamais everyone', () => {
  const m = messageMod({ site: 'nexus', type: 'maj', nom: 'A', version: '1.0.5', ancienne: '1.0.4', jeu: 'CK3', lien: 'https://x.y/1', texte: 't' }, '42');
  assert.equal(m.content, '<@&42>');
  assert.deepEqual(m.allowedMentions, { roles: ['42'] });
  assert.equal(m.embeds[0].data.fields[1].value, '1.0.4 → 1.0.5');
});
