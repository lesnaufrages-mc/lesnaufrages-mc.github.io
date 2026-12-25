import test from 'node:test';
import assert from 'node:assert/strict';
import { estTicketTool, doitAccueillir, choisirConseil, messageRecap, formulaire, messageAccueil } from '../src/tickets-bugs.js';

const tt = { bot: true, id: '557628352828014614', username: 'Ticket Tool' };
test('Ticket Tool reconnu, pas les autres', () => {
  assert.ok(estTicketTool(tt));
  assert.ok(estTicketTool({ bot: true, id: '1', username: 'Ticket Tool Premium' }));
  assert.ok(!estTicketTool({ bot: false, id: '557628352828014614', username: 'Ticket Tool' }));
  assert.ok(!estTicketTool({ bot: true, id: '2', username: 'DISBOARD' }));
});
test('accueil seulement dans un ticket neuf, une seule fois', () => {
  const n = 1_000_000_000;
  assert.ok(doitAccueillir({ auteur: tt, salonCree: n - 5_000, maintenant: n }));
  assert.ok(!doitAccueillir({ auteur: tt, salonCree: n - 60 * 60_000, maintenant: n }));
  assert.ok(!doitAccueillir({ auteur: tt, salonCree: n - 5_000, maintenant: n, dejaVu: true }));
});
test('conseils : le jeu cité passe avant le nom du mod', () => {
  assert.equal(choisirConseil('CK3, Legio Invicta').cle, 'ck3');
  assert.equal(choisirConseil('Bannerlord - Legio Invicta').cle, 'bannerlord');
  assert.equal(choisirConseil('Amor et Imperium').cle, 'bannerlord');
  assert.equal(choisirConseil('Imperium of Wars').cle, 'web');
  assert.equal(choisirConseil('Royal Concubines').cle, 'ck3');
  assert.equal(choisirConseil('un truc', 'crash sur le serveur minecraft').cle, 'minecraft');
  assert.equal(choisirConseil('???').cle, 'general');
});
test('récap : auteur + rôle mentionnés, jamais everyone', () => {
  const m = messageRecap({ type: 'mod', quoi: 'Bannerlord, AEI', version: '1.2.12 / 1.9.2', probleme: 'Crash', etapes: '', autres: '', auteurId: '7', roleIds: ['42'] });
  assert.equal(m.content, '<@7> · <@&42>');
  assert.deepEqual(m.allowedMentions, { users: ['7'], roles: ['42'] });
  assert.equal(m.conseil, 'bannerlord');
  assert.equal(m.embeds[0].data.fields.length, 4);
});
test('formulaire et boutons valides pour Discord', () => {
  for (const t of ['mod', 'jeu']) {
    const f = formulaire(t).toJSON();
    assert.equal(f.components.length, 5);
    for (const r of f.components) assert.ok(r.components[0].label.length <= 45, r.components[0].label);
    assert.ok(f.title.length <= 45);
  }
  const a = messageAccueil();
  for (const b of a.components[0].toJSON().components) assert.ok(b.label.length <= 80);
});
