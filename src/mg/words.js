// Every short word the mini-games shout that is not in content.js. One table, easy to rewrite. Lists are picked from in turn.
export const W = {
  go: 'GO!', time: 'TIME!', you: 'You', combo: 'COMBO', locked: 'Locked in!', everyoneIn: 'Everyone is in!', done: 'Done!', pts: 'points', watch: 'Now watch the others',
  // the ribbon at the start: what to do, in the plainest words. | is where the line breaks. 14 letters a line or fewer.
  goal: { chope: 'Tap the table|when they go', chapteh: 'Tap when it|hits the ring', eraser: 'Pull back,|hit the star', mrt: 'Let them out,|then tap fast', teh: 'Drag the cup|under the tea', seat: 'Hold, then|let go to bump', yusheng: 'Swipe up on|TOSS, then stop', yusheng_xmas: 'Shake it, then|stop on WAIT', paiseh: 'Be the only|one to grab', cracker: 'Avoid the|firecracker', crackerOne: 'Hide it,|then lie', fart: 'Who farted?|Find out!', dash: 'Tap the arrow.|First up wins' },
  chope: { perfect: ['CHOPED!', 'SO FAST!', 'STEADY!'], good: ['GOT IT!', 'NICE SEAT!'], ok: ['JUST NICE!', 'STILL COUNTS!'], slow: ['FINALLY!'], sec: 's', // sec = seconds, after your reaction time
    glare: ['STILL EATING!', 'WRONG TABLE!', 'NOT DONE YET!'], lost: ['TOO SLOW!', 'TAKEN!'],
    chat: ['Got soup left', 'One more sip', 'Wait ah', 'Maybe dessert', 'Later then go'], tease: ['Going... no', 'Just stretching', 'Forgot tissue', 'Checking phone'], bye: ['Okay, going!', 'You can sit!', 'All yours!'] },
  chapteh: { perfect: 'PERFECT!', good: 'GOOD!', ok: 'OK!', drop: ['AIYO!', 'DROPPED!', 'START AGAIN!'], early: 'TOO EARLY!', late: 'TOO LATE!', high: 'WAH, HIGH!' },
  eraser: { bull: 'ON THE STAR!', close: 'SO CLOSE!', nice: 'NICE!', ok: 'OK LAH', far: 'QUITE FAR...', off: 'OFF THE TABLE!', cm: 'cm away', weak: 'Pull back more' },
  teh: { full: ['SHIOK!', 'NICE FOAM!', 'NEXT CUP!'], spill: ['SPILL!', 'WET SHOES!', 'SAYANG!'] },
  yusheng: { toss: 'TOSS!', shake: 'SHAKE!', wait: 'WAIT', ready: 'READY...', good: ['HUAT AH!', 'HIGHER!', 'HENG AH!', 'MORE, MORE!'], xgood: ['MORE SNOW!', 'STILL HOT!', 'SNOWSTORM!', 'SO FAKE!'], // x = Christmas edition
    mess: ['I SAID WAIT!', 'ON THE FLOOR!', 'ON THE SOFA!'], xmess: ['I SAID WAIT!', 'TOO MUCH!', 'ON THE SOFA!'], freeze: 'STEADY!', shakeBtn: 'Use shake', shakeOn: 'Shake is on!', shakeOff: 'Swipe up instead' },
  mrt: { arrive: 'READY...', wait: 'WAIT', push: 'TAP! TAP!', closing: 'HURRY!', movein: 'MOVE IN!', in: "YOU'RE IN!", stuck: 'STUCK!', out: 'BYE BYE!', // the big sign over the platform: one or two short words each
    now: ['CHIONG!', 'SQUEEZE!', 'GO GO GO!'], bounce: ['LET THEM OUT!', 'WAIT LAH!', 'AUNTIE SAW THAT!'], blocked: 'Auntie is blocking you', // bounce = you tapped while people were still getting off
    first: ['SO FAST!', 'GOT PRACTICE!', 'NO SHAME!'], ok: ['SQUEEZED IN!', 'JUST NICE!', 'CAN FIT!'], half: ['BAG STUCK!', 'HALF IN!', 'BAG STILL OUT!'], miss: ['LEFT BEHIND!', 'NEXT ONE 7 MIN!', 'CANNOT FIT!'], squash: ['OOF!', 'AIYO!', 'MY FOOT!'], door: 'AT THE DOOR!', last: 'LAST TRAIN!', nextTrain: 'NEXT TRAIN!' }, // squash = the crowd pushes back
  seat: { hold: 'HOLD', letgo: 'LET GO!', perfect: ['PERFECT!', 'SOLID!', 'BOOM!'], good: ['NICE BUMP!', 'EXCUSE ME!'], late: 'BIT LATE!', weak: ['TOO SOFT!', 'TOO EARLY!'], tap: 'Hold longer', slip: ['SLIPPED!', 'ON THE FLOOR!', 'HELD TOO LONG!'], win: 'SEAT IS OURS!', lose: 'STAND LOR!' },
  paiseh: { grab: 'GRAB', polite: 'ACT POLITE', worth: 'worth', last: 'Last piece!', plate: 'Plate', youGrab: 'You will grab', youPolite: 'You will be polite', secret: 'Nobody can see your choice', eat: 'YUM!', clash: 'PAISEH!', none: 'SO POLITE!', now: 'HANDS OUT!' },
  cracker: { spots: ['LEFT', 'MIDDLE', 'RIGHT'], pickOne: 'Pick one!', oneYou: 'All against you!', bluff: 'It is in the', bluffEnd: 'one. Trust me.', trust: 'Believe or not?', boom: 'KABOOM!', safe: 'SAFE!', gotcha: 'GOTCHA!', change: 'Tap another to change your story', quiet: 'Wait...' },
  dash: { floor: 'Floor', behind: '{k} floors behind {n}', behind1: '1 floor behind {n}', tail: 'Right behind {n}', first: 'You are first', ahead: '{k} floors ahead', ahead1: '1 floor ahead', slip: ['OOPS!', 'WHOSE PLANT?', 'BONK!'], roof: 'ROOF!', places: ['1ST!', '2ND!', '3RD!', '4TH!', '5TH!', '6TH!', '7TH!', '8TH!'], half: 'HALFWAY!', last: 'ALMOST THERE!', fast: 'TURBO!' },
};
// Not Me. {n} = a name. Both secret cards look the same from across the table, on purpose.
W.fart = { secret: 'Only you can see this', peek: 'Hold to see your secret', tap: 'Tap a person', tap2: 'Who farted? Tap a person', tapVote: 'Tap who farted, then vote', hurry: 'Vote now!', self: "That's you!",
  vouch: 'Not {n}!', vouchU: 'Optional. Can lie.', vote: 'It was {n}', voteU: 'Secret vote', vouch0: 'Not them!', vote0: 'It was them', vouched: 'You said it', voted: 'Voted', votedU: 'Keep a straight face', later: 'Everyone has voted!',
  say: 'Not {n}, confirm!', drum: 'It was...', fooled: 'Fooled', right: 'Got it right', floors: '+{k} floors', floor1: '+1 floor', none: 'nobody', stay: 'stays put',
  meFooled: '{n} fooled you!', meRight: 'You knew it!', meGot: ['You got caught!', 'You fooled 1!', 'You fooled {k}!'] };
export const fillIn = (s, v) => s.replace(/\{(\w)\}/g, (_, k) => (v[k] == null ? '' : v[k]));
export const pickOf = (a, i) => (Array.isArray(a) ? a[Math.abs(i | 0) % a.length] : a);
