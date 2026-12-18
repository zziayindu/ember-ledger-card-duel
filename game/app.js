'use strict';
/* Ember Ledger — original lane-duel card game.
   Three lanes, four suits, eight rounds. Win a lane, deal the difference. */

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry(Number(params.get('seed') || Date.now() % 100000));

const MAX_LIFE = 24;
const MAX_ROUNDS = 8;
const DIFF = {
  calm:  { enemyLife: 20, enemyEnergy: -1, label: 'Calm' },
  even:  { enemyLife: 24, enemyEnergy: 0,  label: 'Even' },
  sharp: { enemyLife: 28, enemyEnergy: 1,  label: 'Sharp' }
};

let S = null;
let difficulty = 'even';
let soundOn = true;
let audioCtx = null;

function tone(freq, dur, type) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio is decoration only */ }
}

function buildDeck() {
  const deck = [];
  for (const c of window.CARD_POOL) { deck.push(c.id); deck.push(c.id); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
const byId = (id) => window.CARD_POOL.find((c) => c.id === id);

function newMatch() {
  const d = DIFF[difficulty];
  S = {
    round: 1, phase: 'title', score: 0, streak: 0, bestStreak: 0,
    lanesWon: 0, cardsPlayed: 0, damageDealt: 0,
    player: { life: MAX_LIFE, maxLife: MAX_LIFE, shield: 0, deck: buildDeck(), hand: [], energy: 3, maxEnergy: 3 },
    enemy:  { life: d.enemyLife, maxLife: d.enemyLife, shield: 0, deck: buildDeck(), hand: [], energy: 3, maxEnergy: 3 },
    lanes: [[], [], []], enemyLanes: [[], [], []],
    selected: -1, undoStack: [], log: [], result: null
  };
  draw(S.player, 5); draw(S.enemy, 5);
  logLine('The ledger opens. Round 1 — you have 3 energy.', 'gold');
  render();
}

function draw(who, n) {
  for (let i = 0; i < n; i++) {
    if (who.hand.length >= 7) return;
    if (!who.deck.length) who.deck = buildDeck();
    who.hand.push(who.deck.pop());
  }
}

function logLine(text, cls) {
  S.log.unshift({ text, cls: cls || '' });
  S.log = S.log.slice(0, 14);
}

function lanePower(cards, lane, foeCards) {
  let total = 0;
  for (const id of cards) {
    if (id === '__echo__') { total += 2; continue; }
    const c = byId(id);
    let p = c.power;
    if (window.SUITS[c.suit].home === lane) p += 2;
    if (window.SUITS[c.suit].beats) {
      for (const fid of foeCards) {
        if (byId(fid).suit === window.SUITS[c.suit].beats) { p += 2; break; }
      }
    }
    total += p;
  }
  return total;
}

function applyAbility(card, lane, mine) {
  const me = mine ? S.player : S.enemy;
  const foe = mine ? S.enemy : S.player;
  const who = mine ? 'You' : 'Mara';
  if (card.ability === 'burn') {
    const amt = card.cost >= 4 ? 2 : 1;
    hurt(foe, amt);
    logLine(`${who} burn ${foe === S.enemy ? 'Mara' : 'you'} for ${amt}.`, mine ? 'good' : 'bad');
  } else if (card.ability === 'shield') {
    const amt = card.cost + 1;
    me.shield += amt;
    logLine(`${who} gain ${amt} shield.`, mine ? 'good' : 'bad');
  } else if (card.ability === 'draw') {
    draw(me, 1);
    logLine(`${who} draw a card.`, '');
  } else if (card.ability === 'mend') {
    const amt = card.cost >= 3 ? 4 : card.cost === 2 ? 3 : 2;
    me.life = Math.min(me.maxLife, me.life + amt);
    logLine(`${who} mend ${amt} life.`, mine ? 'good' : 'bad');
  } else if (card.ability === 'surge') {
    me.energy += 1;
    logLine(`${who} surge: +1 energy.`, '');
  } else if (card.ability === 'echo') {
    const myCards = mine ? S.lanes[lane] : S.enemyLanes[lane];
    const foeCards = mine ? S.enemyLanes[lane] : S.lanes[lane];
    if (lanePower(myCards, lane, foeCards) < lanePower(foeCards, lane, myCards)) {
      myCards.push('__echo__');
      logLine(`${who} echo for +2 in ${window.LANE_NAMES[lane]}.`, mine ? 'good' : 'bad');
    }
  }
}

function hurt(who, amt) {
  const blocked = Math.min(who.shield, amt);
  who.shield -= blocked;
  who.life -= (amt - blocked);
  return amt - blocked;
}

function playCard(handIndex, lane) {
  if (!S || S.phase !== 'play') return false;
  const id = S.player.hand[handIndex];
  if (!id) return false;
  const card = byId(id);
  if (card.cost > S.player.energy) { banner('Not enough energy'); tone(160, 0.15, 'square'); return false; }
  S.undoStack.push(JSON.stringify({
    hand: S.player.hand, lanes: S.lanes, energy: S.player.energy,
    life: S.player.life, shield: S.player.shield,
    eLife: S.enemy.life, eShield: S.enemy.shield, deck: S.player.deck, log: S.log
  }));
  S.player.hand.splice(handIndex, 1);
  S.player.energy -= card.cost;
  S.lanes[lane].push(id);
  S.cardsPlayed += 1;
  S.selected = -1;
  logLine(`You play ${card.name} (${card.cost}⚡ ${card.power}◆) to ${window.LANE_NAMES[lane]}.`, '');
  applyAbility(card, lane, true);
  tone(520 + card.power * 30, 0.12, 'triangle');
  checkEnd();
  render();
  return true;
}

function undo() {
  if (!S || S.phase !== 'play' || !S.undoStack.length) return;
  const s = JSON.parse(S.undoStack.pop());
  S.player.hand = s.hand; S.lanes = s.lanes; S.player.energy = s.energy;
  S.player.life = s.life; S.player.shield = s.shield;
  S.enemy.life = s.eLife; S.enemy.shield = s.eShield;
  S.player.deck = s.deck; S.log = s.log; S.selected = -1;
  render();
}

function enemyTurn() {
  const e = S.enemy;
  e.maxEnergy = Math.min(7, 2 + S.round + DIFF[difficulty].enemyEnergy);
  e.energy = e.maxEnergy;
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    for (let i = 0; i < e.hand.length; i++) {
      const card = byId(e.hand[i]);
      if (card.cost > e.energy) continue;
      for (let lane = 0; lane < 3; lane++) {
        const before = lanePower(S.enemyLanes[lane], lane, S.lanes[lane])
                     - lanePower(S.lanes[lane], lane, S.enemyLanes[lane]);
        const trial = S.enemyLanes[lane].concat([card.id]);
        const after = lanePower(trial, lane, S.lanes[lane])
                    - lanePower(S.lanes[lane], lane, trial);
        const gain = (after - before) + card.power * 0.35 - card.cost * 0.2 + rng() * 1.2;
        if (!best || gain > best.gain) best = { i, lane, gain };
      }
    }
    if (!best) break;
    const id = e.hand.splice(best.i, 1)[0];
    const card = byId(id);
    e.energy -= card.cost;
    S.enemyLanes[best.lane].push(id);
    logLine(`Mara plays ${card.name} (${card.cost}⚡ ${card.power}◆) to ${window.LANE_NAMES[best.lane]}.`, '');
    applyAbility(card, best.lane, false);
    if (checkEnd()) return;
  }
}

function settle() {
  let won = 0;
  for (let lane = 0; lane < 3; lane++) {
    const mine = lanePower(S.lanes[lane], lane, S.enemyLanes[lane]);
    const theirs = lanePower(S.enemyLanes[lane], lane, S.lanes[lane]);
    const diff = mine - theirs;
    if (diff > 0) {
      const dealt = hurt(S.enemy, diff);
      S.damageDealt += dealt; S.lanesWon += 1; won += 1;
      S.score += diff * 10;
      logLine(`${window.LANE_NAMES[lane]}: ${mine} vs ${theirs} — Mara takes ${diff}.`, 'good');
    } else if (diff < 0) {
      hurt(S.player, -diff);
      logLine(`${window.LANE_NAMES[lane]}: ${mine} vs ${theirs} — you take ${-diff}.`, 'bad');
    } else if (mine > 0) {
      logLine(`${window.LANE_NAMES[lane]}: ${mine} vs ${theirs} — balanced, no payment.`, 'gold');
    }
  }
  if (won >= 2) { S.streak += 1; S.score += 25 * S.streak; logLine(`Ledger streak ×${S.streak} (+${25 * S.streak}).`, 'gold'); }
  else S.streak = 0;
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  tone(won >= 2 ? 880 : 300, 0.2, 'triangle');
}

function checkEnd() {
  if (S.enemy.life <= 0 || S.player.life <= 0) { finish(S.enemy.life <= 0 && S.player.life > 0); return true; }
  return false;
}

function finish(playerWon) {
  S.phase = 'over';
  S.result = playerWon ? 'win' : 'loss';
  if (playerWon) S.score += 200 + Math.max(0, S.player.life) * 5;
  showOverlay(playerWon);
  render();
}

function endTurn() {
  if (!S || S.phase !== 'play') return;
  S.phase = 'enemy'; S.selected = -1; S.undoStack = [];
  banner('Mara answers…');
  render();
  setTimeout(() => {
    enemyTurn();
    if (S.phase === 'over') { render(); return; }
    settle();
    if (checkEnd()) { render(); return; }
    if (S.round >= MAX_ROUNDS) {
      finish(S.player.life > S.enemy.life);
      return;
    }
    S.round += 1;
    S.lanes = [[], [], []]; S.enemyLanes = [[], [], []];
    S.player.maxEnergy = Math.min(7, 2 + S.round);
    S.player.energy = S.player.maxEnergy;
    draw(S.player, 2); draw(S.enemy, 2);
    S.phase = 'play';
    logLine(`Round ${S.round} — ${S.player.maxEnergy} energy. The book stays open.`, 'gold');
    banner('Your move');
    render();
  }, SHOT ? 30 : 650);
}

function banner(text) { $('banner').textContent = text; }

function cardEl(id, opts) {
  const o = opts || {};
  if (id === '__echo__') {
    const d = document.createElement('div');
    d.className = 'card mini star pop';
    d.innerHTML = '<div class="suit-line">★ Echo</div><div class="art">★</div>' +
      '<div class="cname">Echo +2</div><div class="power">2</div>';
    return d;
  }
  const c = byId(id);
  const suit = window.SUITS[c.suit];
  const el = document.createElement(o.button ? 'button' : 'div');
  el.className = 'card ' + c.suit + (o.mini ? ' mini' : '') + (o.cls ? ' ' + o.cls : '');
  if (o.button) el.type = 'button';
  el.innerHTML =
    '<div class="cost" title="Energy cost">' + c.cost + '</div>' +
    (o.keyHint ? '<div class="key-hint">' + o.keyHint + '</div>' : '') +
    '<div class="suit-line">' + suit.glyph + ' ' + suit.name + '</div>' +
    '<div class="art">' + suit.glyph + '</div>' +
    '<div class="cname">' + c.name + '</div>' +
    (window.ABILITY_LABEL[c.ability] ? '<div class="ability-tag">' + window.ABILITY_LABEL[c.ability] + '</div>' : '') +
    '<div class="ctext">' + c.text + '</div>' +
    '<div class="power" title="Power">' + c.power + '</div>';
  el.title = c.name + ' — cost ' + c.cost + ', power ' + c.power + '. ' + c.text;
  return el;
}

function render() {
  if (!S) return;
  $('stat-round').textContent = 'Round ' + S.round + ' / ' + MAX_ROUNDS;
  $('stat-score').textContent = 'Score ' + S.score;
  $('stat-streak').textContent = 'Streak ×' + S.streak;
  $('enemy-life').textContent = Math.max(0, S.enemy.life);
  $('player-life').textContent = Math.max(0, S.player.life);
  $('enemy-life-fill').style.width = Math.max(0, 100 * S.enemy.life / S.enemy.maxLife) + '%';
  $('player-life-fill').style.width = Math.max(0, 100 * S.player.life / S.player.maxLife) + '%';
  $('enemy-shield').textContent = 'Shield ' + S.enemy.shield + ' · Deck ' + S.enemy.deck.length + ' · Hand ' + S.enemy.hand.length;
  $('player-shield').textContent = 'Shield ' + S.player.shield + ' · Deck ' + S.player.deck.length;
  $('energy-now').textContent = S.player.energy;
  $('energy-max').textContent = S.player.maxEnergy;
  $('energy-pips').textContent = '●'.repeat(Math.max(0, S.player.energy)) + '○'.repeat(Math.max(0, S.player.maxEnergy - S.player.energy));

  const eh = $('enemy-hand'); eh.innerHTML = '';
  S.enemy.hand.forEach(() => {
    const b = document.createElement('div');
    b.className = 'card-back'; b.textContent = '◆';
    eh.appendChild(b);
  });

  const ph = $('player-hand'); ph.innerHTML = '';
  S.player.hand.forEach((id, i) => {
    const c = byId(id);
    const el = cardEl(id, {
      button: true, keyHint: String(i + 1),
      cls: (i === S.selected ? 'selected' : '') + (c.cost > S.player.energy ? ' unaffordable' : '')
    });
    el.addEventListener('click', () => {
      if (S.phase !== 'play') return;
      S.selected = S.selected === i ? -1 : i;
      tone(700, 0.06, 'sine');
      render();
    });
    ph.appendChild(el);
  });
  if (!S.player.hand.length) ph.innerHTML = '<div class="empty">No cards — end the turn to draw.</div>';

  for (let lane = 0; lane < 3; lane++) {
    const es = $('slot-e' + lane), ps = $('slot-p' + lane);
    es.innerHTML = ''; ps.innerHTML = '';
    if (!S.enemyLanes[lane].length) es.innerHTML = '<div class="empty">Mara has not played here</div>';
    S.enemyLanes[lane].forEach((id) => es.appendChild(cardEl(id, { mini: true })));
    if (!S.lanes[lane].length) ps.innerHTML = '<div class="empty">Play a card here</div>';
    S.lanes[lane].forEach((id) => ps.appendChild(cardEl(id, { mini: true })));
    const mine = lanePower(S.lanes[lane], lane, S.enemyLanes[lane]);
    const theirs = lanePower(S.enemyLanes[lane], lane, S.lanes[lane]);
    $('vs' + lane).textContent = theirs + '  vs  ' + mine;
    $('total' + lane).innerHTML = mine === theirs
      ? (mine ? 'Balanced at <b>' + mine + '</b>' : '')
      : (mine > theirs
          ? 'You lead by <b>' + (mine - theirs) + '</b> — Mara would take ' + (mine - theirs)
          : 'Mara leads by <b>' + (theirs - mine) + '</b> — you would take ' + (theirs - mine));
    const laneEl = document.querySelector('.lane[data-lane="' + lane + '"]');
    laneEl.classList.toggle('targetable', S.phase === 'play' && S.selected >= 0);
    laneEl.classList.toggle('won-player', mine > theirs);
    laneEl.classList.toggle('won-enemy', theirs > mine);
  }

  $('btn-end').disabled = S.phase !== 'play';
  $('btn-undo').disabled = S.phase !== 'play' || !S.undoStack.length;
  $('log').innerHTML = S.log.map((l) => '<div class="' + l.cls + '">' + l.text + '</div>').join('');
  if (S.phase === 'play') banner(S.selected >= 0 ? 'Choose a lane (Q / W / E)' : 'Your move');
}

function showOverlay(playerWon) {
  const ov = $('overlay');
  ov.style.display = 'grid';
  $('difficulty').style.display = 'none';
  if (playerWon === undefined) {
    $('overlay-kicker').textContent = 'A LANE-DUEL CARD GAME';
    $('overlay-title').innerHTML = 'EMBER<br>LEDGER';
    $('overlay-text').textContent = 'Every card you play is an entry in the ledger. Win a lane and the difference is paid in life. Three lanes, four suits, eight rounds — balance the book before Mara burns it.';
    $('overlay-rules').style.display = 'flex';
    $('difficulty').style.display = 'flex';
    $('btn-start').textContent = 'Open the ledger';
    return;
  }
  $('overlay-kicker').textContent = playerWon ? 'THE BOOK BALANCES IN YOUR FAVOUR' : 'MARA CLOSES THE BOOK';
  $('overlay-title').innerHTML = playerWon ? 'YOU WIN' : 'YOU LOSE';
  $('overlay-text').textContent =
    (playerWon ? 'Mara\'s ash runs out. ' : 'The last entry is written in ash. ') +
    'Final life — you ' + Math.max(0, S.player.life) + ' · Mara ' + Math.max(0, S.enemy.life) +
    '. Score ' + S.score + ' · lanes won ' + S.lanesWon + ' · damage dealt ' + S.damageDealt +
    ' · best streak ×' + S.bestStreak + ' · cards played ' + S.cardsPlayed + '.';
  $('overlay-rules').style.display = 'none';
  $('btn-start').textContent = 'Play again';
  tone(playerWon ? 1046 : 196, 0.5, 'triangle');
}

function startMatch() {
  rng = mulberry(Number(params.get('seed') || Date.now() % 100000));
  newMatch();
  S.phase = 'play';
  $('overlay').style.display = 'none';
  banner('Your move');
  render();
}

/* ---------- wiring ---------- */
document.querySelectorAll('#difficulty button').forEach((b) => {
  b.addEventListener('click', () => {
    difficulty = b.dataset.diff;
    document.querySelectorAll('#difficulty button').forEach((x) => x.classList.toggle('chosen', x === b));
    newMatch();
  });
});
$('btn-start').addEventListener('click', startMatch);
$('btn-end').addEventListener('click', endTurn);
$('btn-undo').addEventListener('click', undo);
$('btn-new').addEventListener('click', () => { newMatch(); showOverlay(undefined); });
$('btn-help').addEventListener('click', () => { $('help').hidden = false; });
$('btn-help-close').addEventListener('click', () => { $('help').hidden = true; });
$('btn-sound').addEventListener('click', () => {
  soundOn = !soundOn;
  $('btn-sound').textContent = 'Sound: ' + (soundOn ? 'on' : 'off');
});
document.querySelectorAll('.lane').forEach((laneEl) => {
  laneEl.addEventListener('click', () => {
    if (S && S.selected >= 0) playCard(S.selected, Number(laneEl.dataset.lane));
  });
});
document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') { $('help').hidden = !$('help').hidden; return; }
  if (!$('help').hidden) return;
  if ($('overlay').style.display !== 'none' && (k === 'enter' || k === ' ')) { startMatch(); return; }
  if (!S || S.phase !== 'play') return;
  if (k >= '1' && k <= '7') {
    const i = Number(k) - 1;
    if (i < S.player.hand.length) { S.selected = i; render(); }
  } else if (k === 'q' || k === 'w' || k === 'e') {
    if (S.selected >= 0) playCard(S.selected, 'qwe'.indexOf(k));
  } else if (k === 'enter') endTurn();
  else if (k === 'u') undo();
  else if (k === 'n') { newMatch(); showOverlay(undefined); }
  else if (k === 'escape') { S.selected = -1; render(); }
});

/* ---------- deterministic screenshot scenes (real renders of this code) ---------- */
function shotScene(name) {
  rng = mulberry(20261218);
  newMatch();
  if (name === 'title') { showOverlay(undefined); return; }
  S.phase = 'play';
  $('overlay').style.display = 'none';
  if (name === 'table') {
    S.round = 4; S.score = 340; S.streak = 2;
    S.player.life = 19; S.enemy.life = 15; S.player.shield = 3; S.enemy.shield = 2;
    S.player.maxEnergy = 6; S.player.energy = 3;
    S.player.hand = ['kiln-brute', 'mist-mender', 'lucky-comet', 'briar-hound', 'void-accountant'];
    S.enemy.hand = ['ash-warden', 'tide-caller', 'venom-bloom', 'spark-runner'];
    S.lanes = [['ember-scribe'], ['reef-guard'], ['thorn-matron']];
    S.enemyLanes = [['cinder-imp'], ['undertow'], ['seed-keeper']];
    S.selected = 0;
    logLine('Round 4 — Kiln Brute is selected. Ash Lane is its home (+2).', 'gold');
    logLine('Tide Lane: 7 vs 8 — Mara would take 1.', 'good');
    logLine('You play Reef Guard (2⚡ 5◆) to Tide Lane.', '');
    render();
    return;
  }
  if (name === 'win' || name === 'loss') {
    S.round = 8; S.score = name === 'win' ? 860 : 410; S.lanesWon = name === 'win' ? 14 : 7;
    S.damageDealt = name === 'win' ? 27 : 13; S.bestStreak = 3; S.cardsPlayed = 21;
    S.player.life = name === 'win' ? 11 : 0;
    S.enemy.life = name === 'win' ? 0 : 9;
    S.player.hand = ['lucky-comet', 'foam-sprite'];
    S.enemy.hand = ['ash-warden'];
    S.lanes = [['final-entry'], ['deep-leviathan'], []];
    S.enemyLanes = [['kiln-brute'], [], ['root-titan']];
    render();
    showOverlay(name === 'win');
    return;
  }
  render();
}

if (SHOT) shotScene(SHOT);
else { newMatch(); showOverlay(undefined); }
