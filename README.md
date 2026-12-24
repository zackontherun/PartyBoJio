# Party Bo Jio

A Singapore party game for 4 to 8 people, played on your phones. Bots fill the empty seats.

Play: https://zackontherun.github.io/PartyBoJio/

There is a rooftop party tonight on floor 20 of Block 168, and everyone is late. Win quick mini-games to climb the block, choose the safe stairs or the crowded lift, then race the last floors to the roof. The higher you are, the bigger your head start.

## How a game goes

1. **Mini-game.** The winner climbs 3 floors. In team games, the winning side climbs 2.
2. **Payback.** After every second mini-game, whoever came last picks someone, and the lift stops at every floor for them.
3. **Stairs or lift.** Stairs are always 1 floor. The lift is 3 floors, but if too many squeeze in, nobody goes up.
4. **Stairs Only.** After 7 mini-games, everyone races from their own floor to the roof. First up wins.

Nobody gets knocked out.

## The mini-games

| Game | What you do |
| --- | --- |
| Anyone Sitting? | Chope the table the moment someone leaves |
| Chapteh | Keep it up by tapping in time |
| Relief Teacher | Flick your eraser closest to the star |
| Peak Hour | Let people out first, then squeeze into the train |
| Teh, Less Spill | Keep your cup under the pouring tea |
| Shift a Bit | Bump your neighbours along the train seat |
| Lo Hei / Fake Snow | Shake together, freeze on WAIT |
| No, You Take | Be the only one to grab the last piece |
| Trust Me | Hide the firecracker, and lie about it |
| Not Me | Work out who farted in the lift |

It has a Christmas version and a Lunar New Year version.

## Playing together

Tap **Host a room** and send the link or the 4-letter code. Rooms go through two public message relays, with a direct phone-to-phone link as the backup. Names and moves pass through those relays, so nothing private should go in a name. Playing against bots needs no connection once the page has loaded.

## Build

```sh
npm install
npm test
npm run build
```

`npm run build` bundles `src/` into `dist/`. The files at the top of this repository are that build, which is what GitHub Pages serves.

Uses [three.js](https://threejs.org), [MQTT.js](https://github.com/mqttjs/MQTT.js) and [PeerJS](https://peerjs.com). Their licences are next to the files.
