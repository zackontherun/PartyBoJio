// All words in the game. Keep every key and id; change the words.
// Voice: plain first. Say what happened or what to do, the way a person would. About one line in five may be a quiet joke.
// The players are the funny part. ! only for a real win.
export const TITLE = 'Party Bo Jio';
// One line under the logo, 40 letters or fewer. It has to say: the race is the game, the mini-games are on the way.
export const TAGLINE = 'Win mini-games. Race to the roof.';
// name: 12 letters or fewer, because it becomes the player's name when they do not type one.
// The cast: people from the block. Archetypes by job and habit, never by race; skin tones are mixed on purpose.
export const CHARS = {
  auntie:  { name: 'Auntie',     tag: 'Queues first, asks later', color: '#a64f76', accent: '#e08fb2' },
  uncle:   { name: 'Kopi Uncle', tag: 'Same table since 1987',                color: '#f4f1e6', accent: '#ffd23f' },
  nsboy:   { name: 'NS Boy',     tag: 'Booking out tonight', color: '#5d7a3e', accent: '#a4e05a' },
  rider:   { name: 'Rider',      tag: 'Five minutes away', color: '#ff7a2f', accent: '#ff9f45' },
  student: { name: 'School Kid', tag: 'Tuition at five', color: '#2f5aa8', accent: '#5cc8ff' },
  office:  { name: 'Office Guy', tag: 'Still wearing the lanyard',            color: '#7c5cff', accent: '#c39bff' },
  makcik:  { name: 'Makcik',     tag: 'Asks if you have eaten', color: '#18a99a', accent: '#3fe0c8' },
  cyclist: { name: 'Bike Uncle', tag: 'Up at 5 am to ride', color: '#e8302f', accent: '#ff5a4f' },
};
// Animals still live around the block as cameos. They are not playable.
export const CRITTERS = {
  otter:   { name: 'Otter',     tag: 'Ate the condo koi', color: '#9a6a45', accent: '#ffd23f' },
  cat:     { name: 'Block Cat', tag: 'Lives at the void deck', color: '#f39a3d', accent: '#38d6c9' },
  mynah:   { name: 'Mynah',     tag: 'Waiting for your leftovers', color: '#4a3f4f', accent: '#ffb703' },
  hornbill:{ name: 'Hornbill',  tag: 'Visits once a year', color: '#2e3a4d', accent: '#ff9f1c' },
  macaque: { name: 'Macaque',   tag: 'Wants your plastic bag', color: '#b08a63', accent: '#ff5d73' },
  chicken: { name: 'Chicken',   tag: 'Up before you', color: '#e4572e', accent: '#7bd389' },
  lizard:  { name: 'Lizard',    tag: 'Not a crocodile', color: '#6c8a4e', accent: '#c77dff' },
  pangolin:{ name: 'Pangolin',  tag: 'Took a wrong turn', color: '#a9785a', accent: '#4cc9f0' },
};
export const CHAR_IDS = Object.keys(CHARS);
// rule: ONE sentence, 12 words or fewer. how: what to do with your finger, 5 words or fewer. xmas: only what changes at Christmas.
export const GAMES = {
  chope:   { name: 'Anyone Sitting?', rule: 'Tap a table only when the person really leaves.',             how: 'Tap the empty table' },
  chapteh: { name: 'Chapteh',         rule: 'Tap each time the chapteh drops into the ring.',              how: 'Tap in time' },
  eraser:  { name: 'Relief Teacher',  rule: 'Flick your eraser as close to the star as you can.',          how: 'Pull back, let go' },
  teh:     { name: 'Teh, Less Spill', rule: 'Keep your cup under the pouring tea.',                        how: 'Drag the cup' },
  yusheng: { name: 'Lo Hei',          rule: 'Shake or swipe up on TOSS. Stop on WAIT.',                  how: 'Shake or swipe up',
             xmas: { name: 'Fake Snow', rule: 'Shake or swipe up. Stop when it says WAIT.' } },
  mrt:     { name: 'Peak Hour',       rule: 'Let people out first, then tap fast to get in.',          how: 'Wait, then tap fast' },
  seat:    { name: 'Shift a Bit',     rule: 'Hold to lean back. Let go on yellow to bump.',               how: 'Hold, then let go' },
  paiseh:  { name: 'No, You Take',    rule: 'Be the only one to grab the last piece.',                     how: 'Grab or be polite' },
  cracker: { name: 'Trust Me',        rule: 'One player hides the firecracker, the rest avoid it.',       how: 'Pick one',
             xmas: { how: 'Pick a present' } },
  fart:    { name: 'Not Me',          rule: 'Someone farted in the lift. Work out who and vote.',        how: 'Talk, then vote' },
  dash:    { name: 'Stairs Only',     rule: 'Race to the roof by tapping the side that is clear.',         how: 'Tap left or right' },
};
export const MODE = { ffa: 'Everyone for themselves', teams: 'Two teams', one: 'All against one' };
export const TEAMS = ['Chilli', 'No Chilli'];
// Who gets what: engine.js, awards(). Everybody gets one, so every title has to be worth a screenshot.
export const AWARDS = {
  champion: { title: 'High Floor, Corner Unit',    line: 'First to the roof!' },
  unlucky:  { title: 'Made the Lift Beep',         line: 'It was fine until you stepped in.' },
  kiasu:    { title: 'Can Squeeze One More',       line: 'Got stuck in a full lift at least twice.' },
  stairs:   { title: 'Took the Stairs',            line: 'Did not trust the lift.' },
  victim:   { title: 'Stopped at Every Floor',     line: 'Got the slow lift at least twice.' },
  bully:    { title: 'Pressed Every Button',       line: 'Gave out the slow lift at least twice.' },
  greedy:   { title: 'Reached for the Last Piece', line: 'More than once.' },
  boom:     { title: 'Too Trusting',               line: 'Believed the wrong person.' },
  dishes:   { title: 'Here for the Food',          line: 'Came last at least twice.' },
  steady:   { title: 'No Drama',                   line: 'Came, played, went home.' },
};
// For people with no award of their own, by how the last race ended. mid0 to mid2 are places 3 to 7.
export const STEADY = {
  second: { title: 'Next Door to the Winner', line: 'Second to the roof.' },
  last:   { title: 'Enjoyed the View',        line: 'Last to the roof.' },
  mid0:   { title: 'No Drama',                line: 'Came, played, went home.' },
  mid1:   { title: 'Quiet Neighbour',         line: 'Never complained once.' },
  mid2:   { title: 'Mind Own Business',       line: 'Let the others fight.' },
};
// {n} = a player's name, {t} = a team, {s} = spaces (1 or more), {k} = a number (1 or more)
// roundWin: {n} can be several people ("Boon and Siti"), so no "is" or "wins" after it. paisehEat: {n} can be "You", so past tense only.
export const LINES = {
  fartYou: ['It was you. Act normal.', 'It was you. Blame someone else.'],
  fartNot: ['Not you, and not {n}. Someone else.'],
  fartOpen: ['It was {n}.'], fartFooled: ['{k} fooled'], fartNobody: ['Nobody was fooled.'],
  lobby: ['Everyone plays on their own phone.', '"Reaching already" means still at home.', 'A game takes about eight minutes.', 'If your fingers are oily, wipe first.', 'Latecomers join the next game.'],
  roundWin: ['{n} won.'],
  teamWin: ['{t} won.'],
  roundLast: ['{n} came last and picks who gets the slow lift.'],

  prankAsk: ['Who gets the slow lift?'],
  prankWait: ['{n} is choosing who gets the slow lift.'],
  prankDone: ['{n} gets the slow lift.'],

  // The four lift verdicts below are 28 letters or fewer.
  liftAsk: ['Room for {s}. Lift or stairs?'],
  liftOk: ['It fits. Going up.', 'Everyone fits. Going up.'],
  liftBroken: ['Too many. Nobody goes up.', 'It beeped. Nobody goes up.', '"Can squeeze." Cannot.'],
  liftEmpty: ['Nobody took the lift.', 'Nobody trusted the lift.'],
  liftAlone: ['Only one person got in.', 'One person, whole lift.'],
  liftWinners: ['Winners are already up.'],

  paisehEat: ['{n} took it.', '{n} took the last piece.', '{n} asked "nobody want?" and took it.'],
  paisehClash: ['{k} people grabbed. Nobody eats.', '{k} hands, one piece. Nobody eats.', '{k} of you had the same idea.'],
  paisehNobody: ['Nobody took it.', 'Everyone was polite. Nobody eats.', 'Nobody took it. Everybody wanted it.'],

  crackerHide: ['Tap one to hide the firecracker.'],
  crackerClaim: ['Now tap where you say it is. You can lie.'],
  crackerWait: ['{n} is hiding it.', '{n} is hiding it. Watch the face.'],
  crackerBoom: ['{k} picked the firecracker.'],
  crackerSafe: ['Nobody picked the firecracker.'],

  dashIntro: ['Power cut. Take the stairs.'],
  dashSlip: ['Wrong side.'],
  dashTop: ['{n} reached the roof.'],
  podium: ['{n} wins!'],
  left: ['{n} left. A bot takes over.'],

  // Extra lines for one edition: say(key, v, seed, edition) mixes them in with the usual ones.
  lobby_xmas: ['It is 31 degrees. Nice sweater.'],
  lobby_cny: ['Play now, before they ask about your results.'],
  podium_xmas: ['{n} wins!'],
  podium_cny: ['{n} wins!'],
};
export const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? '' : v[k]));
// One line for a key. With an edition ('xmas', 'cny'), that edition's own lines (key_xmas) join the usual ones. Same seed and edition, same line.
const pick = (table, key, v, i, ed) => { const a = (ed && table[key + '_' + ed] || []).concat(table[key] || []); return a.length ? fill(a[i % a.length], v) : ''; };
export const say = (key, v, i = Math.floor(Math.random() * 1e6), edition) => pick(LINES, key, v, i, edition);
export const gameText = (type, edition) => { const g = GAMES[type]; return edition === 'xmas' && g.xmas ? { ...g, ...g.xmas } : g; };

// Lift B, the host. Speaks only when a player needs something: one short, plain sentence, no exclamation marks.
// {n} = a real name, never "You". {n} in after can be several people, so use "won", never "is" or "has".
// {k} = this mini-game, {t} = how many. The screen shows a line only if it is short enough: wake 36, last 32, finale 40, idle 42.
export const HOST = {
  wake: ['I\'m Lift B. The party\'s on the roof.', 'I\'m Lift B. Lift A is not working.'],
  rule1: ['There are {t} mini-games.'],
  rule2: ['Win a mini-game, go up 3 floors.'],
  rule3: ['Then race to the roof. First one up wins.'],

  // The screen stamps the count itself and removes it from this line. Nothing is left, so the lift stays quiet. On purpose.
  round: ['Mini-game {k} of {t}.'],
  last: ['Last mini-game before the race.'],

  express: ['Winners go up 2 extra floors.'],
  drop: ['{n}, down 2 floors.'],
  double: ['Every climb counts double.'],

  after: ['{n} won. Going up.'],
  afterMe: ['You won. Going up.'],
  afterLast: ['{n} came last.'],

  close: ['It\'s close. Anyone can still win.'],
  runaway: ['{n} is far ahead.'],

  finale: ['Power cut. Take the stairs to the roof.'],
  idle: ['Press Ready to start.', 'Someone hasn\'t pressed Ready.'],
  win: ['{n} won.'],

  // Edition lines join the usual ones: hostSay(key, v, seed, edition).
  wake_xmas: ['Merry Christmas. Party on the roof.'],
  wake_cny: ['Happy New Year. Party on the roof.'],
  last_xmas: ['Last mini-game before the race.'],
  last_cny: ['Last mini-game before the race.'],
  win_xmas: ['{n} won.'],
  win_cny: ['{n} won.'],
};
export const hostSay = (key, v, i = Math.floor(Math.random() * 1e6), edition) => pick(HOST, key, v, i, edition);
