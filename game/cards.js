'use strict';
/* Ember Ledger card pool: four suits, readable cost / power, one ability each. */
window.SUITS = {
  ember: { name: 'Ember', glyph: '◆', beats: 'thorn', home: 0 },
  tide:  { name: 'Tide',  glyph: '≈', beats: 'ember', home: 1 },
  thorn: { name: 'Thorn', glyph: '♣', beats: 'tide',  home: 2 },
  star:  { name: 'Star',  glyph: '★', beats: null,    home: -1 }
};

window.CARD_POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', cost: 1, power: 3, ability: 'burn',   text: 'Burn: deal 1 to Mara now.' },
  { id: 'ash-warden',    name: 'Ash Warden',    suit: 'ember', cost: 2, power: 4, ability: 'shield', text: 'Shield: gain 3 shield.' },
  { id: 'kiln-brute',    name: 'Kiln Brute',    suit: 'ember', cost: 3, power: 7, ability: 'none',   text: 'Raw heat. No tricks.' },
  { id: 'ember-scribe',  name: 'Ember Scribe',  suit: 'ember', cost: 2, power: 3, ability: 'draw',   text: 'Draw: take a card.' },
  { id: 'pyre-herald',   name: 'Pyre Herald',   suit: 'ember', cost: 4, power: 8, ability: 'burn',   text: 'Burn: deal 2 to Mara now.' },
  { id: 'spark-runner',  name: 'Spark Runner',  suit: 'ember', cost: 1, power: 2, ability: 'surge',  text: 'Surge: gain 1 energy.' },

  { id: 'tide-caller',   name: 'Tide Caller',   suit: 'tide',  cost: 1, power: 3, ability: 'draw',   text: 'Draw: take a card.' },
  { id: 'reef-guard',    name: 'Reef Guard',    suit: 'tide',  cost: 2, power: 5, ability: 'shield', text: 'Shield: gain 2 shield.' },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  cost: 3, power: 6, ability: 'echo',   text: 'Echo: +2 if you trail in this lane.' },
  { id: 'mist-mender',   name: 'Mist Mender',   suit: 'tide',  cost: 2, power: 3, ability: 'mend',   text: 'Mend: restore 3 life.' },
  { id: 'deep-leviathan',name: 'Deep Leviathan',suit: 'tide',  cost: 5, power: 10,ability: 'none',   text: 'The tide, all at once.' },
  { id: 'foam-sprite',   name: 'Foam Sprite',   suit: 'tide',  cost: 1, power: 2, ability: 'mend',   text: 'Mend: restore 2 life.' },

  { id: 'briar-hound',   name: 'Briar Hound',   suit: 'thorn', cost: 1, power: 3, ability: 'none',   text: 'Teeth first, questions never.' },
  { id: 'thorn-matron',  name: 'Thorn Matron',  suit: 'thorn', cost: 3, power: 6, ability: 'shield', text: 'Shield: gain 4 shield.' },
  { id: 'seed-keeper',   name: 'Seed Keeper',   suit: 'thorn', cost: 2, power: 3, ability: 'draw',   text: 'Draw: take a card.' },
  { id: 'root-titan',    name: 'Root Titan',    suit: 'thorn', cost: 5, power: 11,ability: 'none',   text: 'It was here before the ledger.' },
  { id: 'venom-bloom',   name: 'Venom Bloom',   suit: 'thorn', cost: 2, power: 4, ability: 'burn',   text: 'Burn: deal 1 to Mara now.' },
  { id: 'grove-druid',   name: 'Grove Druid',   suit: 'thorn', cost: 3, power: 5, ability: 'mend',   text: 'Mend: restore 4 life.' },

  { id: 'lucky-comet',   name: 'Lucky Comet',   suit: 'star',  cost: 2, power: 5, ability: 'surge',  text: 'Surge: gain 1 energy.' },
  { id: 'ledger-angel',  name: 'Ledger Angel',  suit: 'star',  cost: 4, power: 7, ability: 'mend',   text: 'Mend: restore 3 life.' },
  { id: 'void-accountant',name:'Void Accountant',suit:'star',  cost: 3, power: 6, ability: 'draw',   text: 'Draw: take a card.' },
  { id: 'final-entry',   name: 'The Final Entry',suit:'star',  cost: 6, power: 13,ability: 'none',   text: 'The book closes itself.' }
];

window.LANE_NAMES = ['Ash Lane', 'Tide Lane', 'Thorn Lane'];
window.ABILITY_LABEL = {
  none: '', burn: 'BURN', shield: 'SHIELD', draw: 'DRAW',
  mend: 'MEND', surge: 'SURGE', echo: 'ECHO'
};
