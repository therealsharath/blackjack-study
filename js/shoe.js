'use strict';

// Shoe management and practice bets

function freshShoe(decks) {
  let a = [];
  for (let i = 0; i < decks; i++) for (const s of SUITS) for (const r of RANKS) a.push({ r, s });
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function shoeProfile(decks, rules) {
  const pen =
    rules.penetration === 'auto'
      ? decks === 1
        ? 50
        : decks === 2
          ? 60
          : decks <= 4
            ? 70
            : 75
      : Number(rules.penetration);
  return {
    pen,
    cut: Math.ceil((decks * 52 * (100 - pen)) / 100),
    style: rules.dealStyle === 'auto' ? (decks === 1 ? 'pitch' : 'shoe') : rules.dealStyle,
    burn: rules.burn,
    burned: false,
    burnCard: null,
  };
}

function makeShoe(decks, rules) {
  const shoe = freshShoe(decks),
    profile = shoeProfile(decks, rules);
  let running = 0;
  if (profile.burn !== 'none') {
    const c = shoe.pop();
    profile.burned = true;
    if (profile.burn === 'visible') {
      profile.burnCard = c;
      running = hiLo(c);
    }
  }
  return { shoe, shoeProfile: profile, running };
}

function validShoeProfile(p, decks) {
  return (
    p &&
    Number.isInteger(p.pen) &&
    p.pen >= 50 &&
    p.pen <= 85 &&
    p.cut === Math.ceil((decks * 52 * (100 - p.pen)) / 100) &&
    ['pitch', 'shoe'].includes(p.style) &&
    ['hidden', 'visible', 'none'].includes(p.burn) &&
    typeof p.burned === 'boolean' &&
    (p.burned && p.burn === 'visible' ? validCard(p.burnCard) : p.burnCard === null)
  );
}

function shuffleDue() {
  return s.shoe.length <= s.shoeProfile.cut;
}

function reshuffle() {
  Object.assign(s, makeShoe(s.decks, s.rules));
  s.shoeNo++;
}

function shoeDescription() {
  const p = s.shoeProfile;
  return (
    'Active shoe: ' +
    (p.style === 'pitch' ? 'hand-dealt / pitch (your own cards remain visible)' : 'face-up shoe') +
    ' · ' +
    p.pen +
    '% dealt target · Cut at ' +
    p.cut +
    ' cards remaining · ' +
    (p.burned
      ? p.burn === 'visible'
        ? 'Burn card exposed: ' + cardText([p.burnCard])
        : 'One unseen burn card'
      : 'No burn card recorded') +
    ' · ' +
    (shuffleDue()
      ? 'Cut reached: shuffle before next round.'
      : 'Finish the current round when the cut is reached.')
  );
}

function practiceUnits(tc) {
  const n = Math.floor(tc);
  return n <= 0 ? 1 : n === 1 ? 2 : n === 2 ? 4 : n === 3 ? 6 : 8;
}

function practiceBet(r) {
  const due = shuffleDue(),
    same = s.shoeNo === r.shoeNo,
    tc = due ? 0 : s.shoe.length ? s.running / (s.shoe.length / 52) : 0,
    units = practiceUnits(tc);
  return { units, amount: units * s.minBet, tc, due, same };
}

function draw(visible = true) {
  if (!s.shoe.length) throw new Error('Shoe exhausted');
  let c = s.shoe.pop();
  if (visible) s.running += hiLo(c);
  return c;
}
