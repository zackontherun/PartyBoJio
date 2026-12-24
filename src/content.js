// All words in the game. Keep every key and id; change the words.
// Voice: dry, a bit tired, seen it all. If a line sounds like an advert, cut it.
export const TITLE = 'Party Bo Jio';
// One line under the logo, 40 letters or fewer. It has to say: the race is the game, the mini-games are on the way.
export const TAGLINE = 'Race to the roof. Mini-games in the way.';
// name: 12 letters or fewer, because it becomes the player's name when they do not type one.
// The cast: people from the block. Archetypes by job and habit, never by race; skin tones are mixed on purpose.
export const CHARS = {
  auntie:  { name: 'Auntie',     tag: 'Queue first, ask what later',          color: '#a64f76', accent: '#e08fb2' },
  uncle:   { name: 'Kopi Uncle', tag: 'Same table since 1987',                color: '#f4f1e6', accent: '#ffd23f' },
  nsboy:   { name: 'NS Boy',     tag: 'Can sleep standing up',                color: '#5d7a3e', accent: '#a4e05a' },
  rider:   { name: 'Rider',      tag: 'Knows every loading bay',              color: '#ff7a2f', accent: '#ff9f45' },
  student: { name: 'School Kid', tag: 'Tuition at 5, piano at 7',             color: '#2f5aa8', accent: '#5cc8ff' },
  office:  { name: 'Office Guy', tag: 'Still wearing the lanyard',            color: '#7c5cff', accent: '#c39bff' },
  makcik:  { name: 'Makcik',     tag: 'You have not eaten enough',            color: '#18a99a', accent: '#3fe0c8' },
  cyclist: { name: 'Bike Uncle', tag: 'Rode here from Changi, will tell you', color: '#e8302f', accent: '#ff5a4f' },
};
// Animals still live around the block as cameos. They are not playable.
export const CRITTERS = {
  otter:   { name: 'Otter',     tag: 'Toured your condo, ate the koi',    color: '#9a6a45', accent: '#ffd23f' },
  cat:     { name: 'Block Cat', tag: 'Void deck management',              color: '#f39a3d', accent: '#38d6c9' },
  mynah:   { name: 'Mynah',     tag: 'Thought you were done eating',      color: '#4a3f4f', accent: '#ffb703' },
  hornbill:{ name: 'Hornbill',  tag: 'One visit, 200 photos in the chat', color: '#2e3a4d', accent: '#ff9f1c' },
  macaque: { name: 'Macaque',   tag: 'Interested in your plastic bag',    color: '#b08a63', accent: '#ff5d73' },
  chicken: { name: 'Chicken',   tag: 'Thinks 4.50 am is late',            color: '#e4572e', accent: '#7bd389' },
  lizard:  { name: 'Lizard',    tag: 'Not a crocodile, stop calling',     color: '#6c8a4e', accent: '#c77dff' },
  pangolin:{ name: 'Pangolin',  tag: 'Just arrived, wants to go home',    color: '#a9785a', accent: '#4cc9f0' },
};
export const CHAR_IDS = Object.keys(CHARS);
// rule: ONE sentence, 12 words or fewer. how: what to do with your finger, 5 words or fewer. xmas: only what changes at Christmas.
export const GAMES = {
  chope:   { name: 'Anyone Sitting?', rule: 'Tap a table only when the person really leaves.',             how: 'Tap the empty table' },
  chapteh: { name: 'Chapteh',         rule: 'Tap each time the chapteh drops into the ring.',              how: 'Tap in time' },
  eraser:  { name: 'Relief Teacher',  rule: 'Flick your eraser as close to the star as you can.',          how: 'Pull back, let go' },
  teh:     { name: 'Teh, Less Spill', rule: 'Keep your cup under the pouring tea.',                        how: 'Drag the cup' },
  yusheng: { name: 'Lo Hei',          rule: 'Shake when it says TOSS, freeze on WAIT.',                  how: 'Shake or swipe up',
             xmas: { name: 'Fake Snow', rule: 'Shake hard, but freeze when it says WAIT.' } },
  mrt:     { name: 'Peak Hour',       rule: 'Let people out first, then tap fast to squeeze in.',          how: 'Wait, then tap fast' },
  seat:    { name: 'Shift a Bit',     rule: 'Hold to lean away, let go at the top to bump.',               how: 'Hold, then let go' },
  paiseh:  { name: 'No, You Take',    rule: 'Be the only one to grab the last piece.',                     how: 'Grab or be polite' },
  cracker: { name: 'Trust Me',        rule: 'One player hides the firecracker, the rest avoid it.',       how: 'Pick one',
             xmas: { how: 'Pick a present' } },
  fart:    { name: 'Not Me',          rule: 'Someone farted in the lift. Work out who, then vote.',        how: 'Talk, then vote' },
  dash:    { name: 'Stairs Only',     rule: 'Race to the roof by tapping the side that is clear.',         how: 'Tap left or right' },
};
export const MODE = { ffa: 'Everyone for themselves', teams: 'Two teams', one: 'All against one' };
export const TEAMS = ['Chilli', 'No Chilli'];
// Who gets what: engine.js, awards(). Everybody gets one, so every title has to be worth a screenshot.
export const AWARDS = {
  champion: { title: 'High Floor, Corner Unit',   line: 'No west sun either. Everybody is jealous.' },
  unlucky:  { title: 'Made the Lift Beep',        line: 'It was fine until you stepped in.' },
  kiasu:    { title: 'Can Squeeze One More',      line: 'The lift disagreed. Twice, at least.' },
  stairs:   { title: '10,000 Steps, All Up',      line: 'Not panting. Just standing here for a while.' },
  victim:   { title: 'Stopped at Every Floor',    line: 'Nobody bothers to jam a weak player.' },
  bully:    { title: 'Pressed Every Button',      line: 'Then walked out at level 2, very calm.' },
  greedy:   { title: 'Reached for the Last Piece', line: 'Everybody wanted to. You had no such problem.' },
  boom:     { title: 'Sees the Good in People',   line: 'Including the one with the firecracker.' },
  dishes:   { title: 'Here for the Food',         line: 'Games are what happens between plates.' },
  steady:   { title: 'Said Bye Once and Left',    line: 'No drama. No second goodbye at the lift.' },
};
// {n} = a player's name, {t} = a team, {s} = spaces (1 or more), {k} = a number (1 or more)
// roundWin: {n} can be several people ("Boon and Siti"), so no "is" or "wins" after it. paisehEat: {n} can be "You", so past tense only.
export const LINES = {
  fartYou: ['It was you. Act normal.', 'It was you. Say nothing. Look at the ceiling.', 'It was you. Blame someone smaller.'],
  fartNot: ['Not you. And you know it was not {n}.', 'You are innocent. So is {n}.'],
  fartOpen: ['It was {n}. The whole time.', '{n}. In a closed lift.', '{n} said nothing. {n} knew.'],
  fartFooled: ['{k} fooled'], fartNobody: ['Nobody was fooled.'],
  lobby: ['"Reaching already" means still at home.', 'Somebody is still looking for parking.', 'If your fingers are oily, wipe first.', 'The sofa is full. Take a plastic stool.',
    'Beware the cousin who asks "how to play?"', 'Latecomers play the next one. Rules are rules.', 'Eight minutes only. The food can wait.'],
  roundWin: ['Make way for {n}!', 'Fine. {n}.', '{n} will bring this up again.', 'Of course it was {n}.', '{n} practised at home.', '{n}, barely looking.', 'Nobody stopped {n}. Why?'],
  teamWin: ['{t} wins. Argue later.', 'Fine, {t} wins.', 'Hold the lift for {t}!', '{t} actually worked together.', '{t}, everybody up!'],
  roundLast: ['{n} came last and gets the buttons.', '{n} came last. Suddenly everyone is nice.', '{n} came last and is blaming the phone.', 'Last place is {n}. Somebody will pay.', '{n} came last on purpose, apparently.'],

  prankAsk: ['Press every button in whose lift?', 'Who gets the slow lift?', 'Whose lift stops at every floor?', 'Who was laughing just now?', 'Who did not hold the door for you?', 'Who looks like they are in a hurry?'],
  prankWait: ['{n} is picking a lift to spoil.', '{n} is taking this personally.', 'Act natural. {n} is choosing.', '{n} remembers who laughed.', 'Do not look at {n}.', '{n} is looking around.'],
  prankDone: ['{n} stops at every single floor.', 'Level 2. Level 3. Level 4. Sorry, {n}.', 'Doors opening. Doors closing. Poor {n}.', '{n} should have taken the stairs.', '{n} will be home by tomorrow.', '{n} gets a tour of the whole block.'],

  liftAsk: ['Room for {s}. Squeeze in?', 'Space for {s}. You going?', 'Room for {s}. After you?', 'Only {s} can fit. Take the chance?', 'Room for {s}, and everyone is late.', 'Room for {s}. Do the maths.'],
  liftOk: ['Going up! Nobody breathe.', 'Full, but moving!', 'It fits! Stare at the floor number.', 'Going up. Who brought durian?', 'No beep! Go, go, go!', 'Going up! Wave to the stairs people.', 'Squeezed in. Nobody say anything.'],
  liftBroken: ['"Can squeeze." Cannot.', 'Too many inside. Nobody steps out.', 'It beeped. Blame the last one in.', 'Overloaded. Nobody goes anywhere.', 'It beeped. Everyone looked at their shoes.', 'Lift stuck. Now everybody is late.'],
  liftEmpty: ['Nobody trusts the lift.', 'The whole lift was free, you know.', 'Doors open. Nobody. Doors close.', 'An empty lift, and everyone is climbing.', 'All that space. Nobody believed it.'],
  liftAlone: ['One person, whole lift.', 'Private lift! Very condo.', 'Somebody pressed "close" very fast.', 'Nobody else dared. Straight up!', 'Enough room in there to lie down.'],
  liftWinners: ['Winners already upstairs.', 'Winners are home with the aircon on.', 'Winners do not need the lift.', 'Winners watching from the corridor.', 'Winners upstairs, shoes already off.'],

  paisehEat: ['{n} took it. Zero shame.', '{n} asked "nobody want?" and took it.', '{n} did not even look up.', '{n} ate it while everyone was being nice.', '{n} took the last piece and chewed slowly.', '{n} waited for nobody.'],
  paisehClash: ['{k} hands, one piece, nobody eats.', '{k} people reached. {k} people froze.', '{k} of you had the same idea.', '{k} hands stuck in mid air. So paiseh.', '{k} hands out, {k} hands back.', 'Caught {k} of you being hungry.'],
  paisehNobody: ['"You take." "No, you take." Nobody took.', 'Everybody looked at it. Nobody moved.', '"I\'m full." Everyone is lying.', 'So polite that it went cold.', 'Nobody took it. Everybody wanted it.'],

  crackerHide: ['Tap one to hide the firecracker.', 'Hide the firecracker. Keep a straight face.', 'Which one gets the firecracker?', 'Tap a hiding place. No smiling.'],
  crackerClaim: ['Now point at one. You can lie.', 'Tell them where it is. Or lie.', 'Now tap where you want them to think it is.', 'Point at one and look honest.'],
  crackerWait: ['{n} is hiding it...', '{n} is hiding it and trying not to smile.', '{n} has gone very quiet.', '{n} is taking too long. Suspicious.', 'Watch {n}. Watch the face.'],
  crackerBoom: ['{k} caught!', '{k} kena!', 'Boom! Got {k} of you!', '{k} picked the loud one!', '{k} trusted too easily!'],
  crackerSafe: ['Nobody fell for it!', 'Worst liar in the room.', 'All that acting for nothing.', 'Everyone siam! Nobody caught.', 'Not one person caught.'],

  dashIntro: ['Power cut! No lift. Take the stairs!', 'You are late, so the lift broke. Run!', 'Lift broke down. Of course it did. Run!', 'Blackout! Everybody up the stairs!', 'Lift under repair since ten seconds ago. Run!'],
  dashSlip: ['Mind the plant!', 'Whose laundry is this?', 'Who parks a plant here?', 'Wrong side!', 'Sorry, auntie\'s plant!'],
  dashTop: ['{n} reached the roof!', '{n} is up there already!', '{n} made it, not even panting.', 'Roof! {n} is waving at you.'],
  podium: ['{n} wins the block!', '{n} owns the roof. Be nice.', 'Everybody look up. It is {n}!', '{n} wins and is buying supper!', '{n} wins. No rematch until dessert.'],
  left: ['{n} left. A bot takes over.', '{n} left without saying bye. Bot is in.', '{n} is saying bye at the door. Bot plays.', '{n} had to go. A bot takes the seat.'],

  // Extra lines for one edition: say(key, v, seed, edition) mixes them in with the usual ones.
  lobby_xmas: ['It is 31 degrees. Nice sweater.', 'The turkey is dry. Nobody say anything.', 'Log cake later. Game first.', 'Somebody wrapped that gift in the car.'],
  lobby_cny: ['Play now, before they ask about your results.', 'Third house today. Still eating.', 'Oranges down, phones up.', 'Nobody can ask you questions during a game.'],
  podium_xmas: ['{n} gets the last log cake!', '{n} wins! Best present today.'],
  podium_cny: ['{n} gets the last pineapple tart!', '{n} wins! Pass the oranges up.'],
};
export const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? '' : v[k]));
// One line for a key. With an edition ('xmas', 'cny'), that edition's own lines (key_xmas) join the usual ones. Same seed and edition, same line.
const pick = (table, key, v, i, ed) => { const a = (ed && table[key + '_' + ed] || []).concat(table[key] || []); return a.length ? fill(a[i % a.length], v) : ''; };
export const say = (key, v, i = Math.floor(Math.random() * 1e6), edition) => pick(LINES, key, v, i, edition);
export const gameText = (type, edition) => { const g = GAMES[type]; return edition === 'xmas' && g.xmas ? { ...g, ...g.xmas } : g; };

// Lift B, the host. A lift that has worked every day since the block opened, next to one that has not.
// Voice: a dry civil servant, one weekend from quitting, who would never actually quit. Flat, short, petty, fond of everyone.
// Never explains a joke, never cheers, no exclamation marks. Talks about what it sees: sofas, durians, bicycles, level 9.
// {n} = a real name, never "You". {n} in after can be several people, so use "won" or a comma, never "is" or "has".
// {k} = this mini-game, {t} = how many. 28 to 48 letters is right, 60 is the limit with a long name in it.
export const HOST = {
  wake: ['Evening. I\'m Lift B. Don\'t ask about Lift A.', 'Please stop pressing. I felt it the first time.', 'One party on the roof. One lift working. Me.', 'I\'m Lift B. Lift A is resting. Since 2011.',
    'Party\'s on the roof. I can\'t carry all of you.', 'I\'m Lift B. Whoever has the durian, I know.', 'Oh good. Everybody, at the same time. As usual.', 'I\'m Lift B. My break started nine minutes ago.'],
  // These three teach the whole game. Clear first, funny second.
  rule1: ['I can\'t take everyone. So, {t} mini-games.', '{t} mini-games. They decide who I carry.', 'Everyone wants to go up. So, {t} mini-games.'],
  rule2: ['Win one and I take you up 3 floors.', 'Win a mini-game, ride up 3 floors.', 'Winners ride up 3 floors. The rest can discuss.'],
  rule3: ['Then you race to the roof. First one up wins.', 'Then race to the roof. First one wins. I rest.', 'Then a race to the roof. Higher floor, head start.'],

  round: ['Mini-game {k} of {t}. Level 9 already complained.', 'Mini-game {k} of {t}. One of you won\'t read the card.', '{k} of {t}. Lift A would\'ve broken down by now.', 'Someone scratched my door. Also, mini-game {k} of {t}.',
    'Mini-game {k} of {t}. Level 4 is watering plants again.', 'Mini-game {k} of {t}. Somebody\'s sofa needs me at 10.', 'Mini-game {k} of {t}. I\'m not nervous for you.', 'Mini-game {k} of {t}. Someone is holding my door for a cousin.', '{k} of {t}. Please finish chewing first.',
    'Mini-game {k} of {t}. Level 12 pressed me and walked away.', '{k} of {t}. Your uncle says he used to be good at this.', 'Mini-game {k} of {t}. I smell durian. Nobody move.', '{k} of {t}. The loser carries the oranges.'],
  last: ['Last one. Really last, not karaoke last.', 'Last mini-game. After this you\'re on your own.', 'Last one. If you\'ve been saving energy, for what?', 'Last one. Then everybody says bye for an hour.',
    'Last mini-game. I won\'t say I\'ll miss this.', 'Last mini-game. Whoever\'s losing just sat up.'],

  express: ['Express tonight. Winners go up 2 extra floors.', 'Approval came through. Winners get 2 extra floors.', 'Not stopping for level 5. Winners go 2 extra floors.', 'Winners go up 2 extra floors. Lift A could never.',
    '2 extra floors for winners. Offer expires tonight.', 'I\'m in a good mood. 2 extra floors for winners.', 'Winners get 2 extra floors. Tell nobody at level 9.'],
  drop: ['{n}, too comfortable up there. Down 2 floors.', '{n}, your food delivery is here. Down 2 floors.', 'Someone below pressed first. {n}, down 2 floors.', '{n}, wrong block. Down 2 floors.',
    'I pressed the wrong button. {n}, down 2 floors.', '{n}, you\'re first. That\'s the problem. Down 2.', '{n}, down 2. Nothing personal. A bit personal.', '{n}, you left your umbrella. Down 2 floors.'],
  double: ['Public holiday rates. Every climb counts double.', 'Overtime. Every climb counts double.', 'Every climb counts double. Yes, stairs also.', 'Someone leaned on my panel. Every climb is double.',
    'Every climb counts double. Hold on to your food.', 'Every climb counts double. Last place, wake up.', 'Every climb counts double. I\'ll fill in the form later.'],

  after: ['{n}, get in. Everyone else, step back.', '{n}, stand at the back. You\'re going far.', '{n} won. I\'ll pretend I expected it.', 'Doors open. {n} only, please.',
    '{n}, going up. No waving at the others.', '{n} won. I\'ve already told level 9.', '{n}, get in. Don\'t lean on the buttons.', '{n} won. The rest of you, act happy.'],
  afterMe: ['Fine. Get in. Wipe your feet.', 'You won. I had you down as a stairs person.', 'Well done. I say that once a night.', 'In you get. Press nothing. I know the way.',
    'Going up. Go on, look back at them once.', 'You won. I\'m keeping the CCTV.', 'You won. Stand in the middle. Enjoy the space.', 'Okay lah, that was good. Don\'t tell the others.'],
  afterLast: ['{n} came last. Still ahead of Lift A.', '{n}, the stairs are free. Always have been.', '{n} came last. I\'ve seen bicycles do better.', '{n} came last. Go press some buttons. It helps.',
    '{n} came last, but with a lot of confidence.', '{n}, last. We don\'t have to talk about it.', '{n} came last. I held the door. I tried.', 'Last place, {n}. Have a curry puff.'],

  close: ['Very close. I\'ve stopped pretending not to look.', 'Close race. Level 9 has come out to watch.', 'Anyone can still win. I checked. Even you.', 'Nobody is winning by much. Nobody is winning well.',
    'You could all fit on one landing. Please don\'t.', 'This close, and nobody has started arguing. Yet.', 'Close race. If I had palms, they\'d be sweating.'],
  runaway: ['{n}, far ahead. I\'ll think of something.', '{n}, send us a photo from up there.', '{n}, way up there. Someone press something.', 'Can anyone still see {n}? Exactly.',
    'At this rate {n} can start the party alone.', '{n} went up and forgot about us.', '{n} must have better wifi up there.'],

  finale: ['No power. Now I\'m Lift A. Take the stairs.', 'One steamboat too many. Power trip. Stairs.', 'Lights out. I can\'t move. You can. Stairs.', 'Power trip. That\'s me done. Take the stairs.',
    'Blackout. Finally, a break. Stairs are that way.', 'I\'m stuck. You have stairs. First to the roof.', 'That was the power. Back on Monday. Stairs.'],
  idle: ['I\'ve had sofas move in faster than this.', 'Someone\'s in the toilet. It\'s fine. We\'ll wait.', 'Someone hasn\'t pressed Ready. I\'m not naming names.', 'No rush. Really. Look at me, not rushing.',
    'Press Ready. I\'ve started humming.', 'Ready is a button. Of all people, I\'d know.', 'Somebody is replying to the family chat.', 'My doors are getting tired. Press Ready.'],
  win: ['{n} got to the roof without me. I\'m fine.', '{n} won. Level 9 clapped. Level 9 never claps.', '{n} got there first. Save me a plate.', 'Well done, {n}. Now everyone has to come down.',
    '{n} won. Same time next year. I\'ll be here.', '{n} won. I\'ll put up a notice.', '{n} won. Lift A had no comment.'],

  // Edition lines join the usual ones: hostSay(key, v, seed, edition).
  wake_xmas: ['Lift A got a wreath. It doesn\'t even work.', 'I\'m Lift B. Someone put tinsel on me. I said no.', 'I\'m Lift B. I\'ve carried nine log cakes today.', 'Party\'s on the roof. The turkey went up first.'],
  wake_cny: ['I\'m Lift B. Mind the lion. It\'s also going up.', 'They hung the lantern on Lift A. Noted.', 'Everybody visiting. Nobody taking the stairs.', 'I\'m Lift B. That\'s forty boxes of oranges today.'],
  last_xmas: ['Last mini-game. The log cake is melting.', 'Last one. Then you can act surprised by your gift.', 'Last mini-game. Then the gift exchange. Be brave.'],
  last_cny: ['Last mini-game. The next house is calling.', 'Last one. The pineapple tarts are down to three.', 'Last mini-game. Someone already said bye twice.'],
  win_xmas: ['{n} got there before the turkey got cold.', '{n} got the roof. I got tinsel. It\'s fine.', 'Merry Christmas, {n}. Bring me down some cake.'],
  win_cny: ['{n} beat the lion to the roof. The lion\'s upset.', '{n} won. That\'s next year\'s topic settled.', 'Happy New Year, {n}. Leave some tarts.'],
};
export const hostSay = (key, v, i = Math.floor(Math.random() * 1e6), edition) => pick(HOST, key, v, i, edition);
