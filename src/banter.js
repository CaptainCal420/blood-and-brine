// Lines for friendships that depend on your record (career.js decides who is friends with whom). Clips: quips/s_<id>.mp3
/** What they are called out loud. */
export const CALL = { wa: 'Fenwick', wb: 'Gibbens', wc: 'Mary', wd: 'Hands', we: 'Fernon', wf: 'Pip', wg: 'Owen', wh: 'Tom', ba: 'Percival', bb: 'Wilkins', bc: 'Ned', bd: 'Sergeant', be: 'Dudley', bf: 'Hugh', bg: 'Bob', bh: 'Boston' };
/** After shouting a dead friend's name. mate_<c><speaker><friend> */
export const MOURN = {
  wa: 'I was supposed to go first!', wb: 'Gibbens carry you home.', wc: 'Gerald, we have work to do!', wd: 'I had so few people.', we: "You can't die, you still owe me money!", wf: 'Please get up. Please.', wg: "They're dead! They're all dead!", wh: 'I was saving you a biscuit.',
  ba: 'I was about to introduce you to Father!', bb: 'Rest easy, young one.', bc: 'We were going to go home together!', bd: 'Permission to die was not given!', be: 'I saved you the good sandwich!', bf: 'There is no rhyme for this.', bg: 'You never once asked about the moustache.', bh: 'Somebody is paying for that.'
};
/** Said to whoever on their side has done the most damage. praise_<who> */
export const PRAISE = {
  wa: "I've seen a lot of killers. You're the best of 'em.", wb: 'You smash good. Gibbens make you a sandwich.', wc: 'Gerald wants your autograph.', wd: 'You scare me. I mean that warmly.', we: "You're nearly as good as me. Nearly.", wf: 'Can I stand next to you? Forever?', wg: "You're a beast! I love it! Hit something else!", wh: "If I had more teeth, I'd smile wider.",
  ba: 'I have told everyone that we are related.', bb: "Finest work I've seen in sixty years.", bc: 'I feel much braver when you are about.', bd: 'Outstanding. Do not let it go to your head.', be: "You're my hero! Will you sign my sandwich?", bf: 'I have written you eleven verses. All good ones.', bg: 'You fight like my mother. That is high praise.', bh: 'Remind me never to switch sides on you.'
};
/** What a pawn answers when it is praised. thx_<who> */
export const THANKS = {
  wa: "Ah, get away. It's mostly falling over.", wb: 'Gibbens blushing. Face is hot.', wc: "Aw! Gerald's gone all red. Redder.", wd: 'Stop. I might feel something.', we: "Go on. Don't stop there.", wf: 'Me? Are you sure? Me?', wg: "I'm not crying! You're crying!", wh: "Stop it. You'll make my tooth blush.",
  ba: 'Naturally. Do go on.', bb: 'Bless you. I shall need a sit down.', bc: 'Does this mean I can go home now?', bd: 'Noted. I shall allow one smile.', be: 'Best! Day! Ever!', bf: 'Slower, please. I am writing this down.', bg: 'Why thank you, dear. I mean, cheers, mate.', bh: "I'll take that in snacks, thanks."
};
/** Said to any friend, and what any friend says back. pal_<who>, aye_<who> */
export const PAL = {
  wa: 'Stick with me, sailor. I know where the rum is.', wb: 'You are friend of Gibbens. Gibbens decided.', wc: 'We should stab something together. As friends.', wd: 'I tolerate you. Tell no one.', we: "Us two? We're the best looking ones here.", wf: "You'll wait for me, won't you?", wg: "Anyone bothers you, I bite 'em first!", wh: "Between us, we've got plenty of teeth. Mostly yours.",
  ba: 'You may stand near me. It is an honour.', bb: 'Did I ever tell you about the old days?', bc: "Do you think we'll be all right?", bd: 'Your boots are acceptable. Well done.', be: 'Want half my sandwich? You can have the big half!', bf: 'You are in my poem. You survive until verse nine.', bg: 'Do I look manly today? Be honest.', bh: 'After this, drinks are on the king.'
};
export const AYE = {
  wa: 'Aye. If my knees last.', wb: 'Gibbens like this.', wc: "Ha! That's why I like you.", wd: 'Fine. But no hugging.', we: 'Obviously, mate. Obviously.', wf: 'Really? You mean it?', wg: 'Yes! I mean it! Yes!', wh: "I'll drink to that.",
  ba: 'Well, quite. Naturally.', bb: 'Eh? Speak up, dear.', bc: 'If you say so. I do hope so.', bd: 'Agreed. As you were.', be: "Yes! I knew we'd be best friends!", bf: "Oh, that's rather lovely.", bg: 'Yes. In a manly way.', bh: 'Sure thing, pal.'
};
/** Nobody hangs around with somebody who never hits anything. lone_<who> */
export const LONE = {
  wa: "Nobody visits me. I think they think I'm furniture.", wb: 'Gibbens have nobody to hug today.', wc: "It's just you and me, Gerald.", wd: 'Nobody talks to me. Good. Mostly good.', we: 'How has nobody noticed me? Look at me!', wf: "I haven't hit anybody yet. Is that why nobody sits with me?", wg: "I don't need friends! I need somebody to hit!", wh: "I saved a seat. Nobody came. I'll keep saving it.",
  ba: 'Nobody has asked me to lunch. Clearly an oversight.', bb: "They've stopped asking me along. I expect I nodded off.", bc: 'Nobody would notice if I went home. Would they?', bd: 'I eat alone. It is efficient.', be: "I made sandwiches for everyone. There's quite a lot left.", bf: 'Alone again. At least it is good material.', bg: 'Nobody ever asks Bob. Not that Bob minds.', bh: 'Nobody trusts the new guy. Fair enough.'
};
/** Captain Calico to his favourite, and when he loses them. love_wk_<file>, loss_wk_<file>. The other three keep it short: loss_<piece> */
export const LOVE = { a: 'Fenwick! Old bones, fresh kills. Yer a bloody marvel.', b: 'Gibbens! Ye great beautiful wrecking ball. Double rum for you.', c: 'Mary! Remind me never to owe you money.', d: "Hands! Nobody kills like you, mate. Yer drinkin' at my table.", e: 'Fernon! Pretty and deadly. Just like me.', f: 'Pip! Look at you, ye tiny bloody terror!', g: "Owen! Stay angry, mate. It's workin'.", h: "Tom! Two teeth, and ye've bitten half their navy!" };
export const LOSS = {
  wk: { a: 'Not Fenwick! He taught me to tie a knot, the old bastard.', b: 'Gibbens! It took a whole navy to put him down!', c: "Mary! Somebody bring me her knife. I've got work for it.", d: 'Hands! Best killer I had, and the best mate.', e: "Fernon! They'll pay for that pretty face!", g: "Owen! I'll be angry for the both of us now!", h: "Tom! I'll wear his teeth round my neck!" },
  wq: 'That one was mine.', bk: 'Not my best man!', bq: 'We were fond of that one.'
};
/** The pirate castle, about whoever is really standing in front of its cannon: a pawn by name, or anybody else by trade. block_wr_<file or piece> */
export const BLOCKED = { ...Object.fromEntries([...'abcdefgh'].map(f => [f === 'b' ? 'pb' : f, /* b alone is the bishop */ `Oi, ${CALL['w' + f]}! You're standing in my line of fire!`])), b: 'Who parked a bishop in my line of fire?', n: 'Who parked a horse in my line of fire?', q: "There's a queen in my line of fire. Not that I'm complaining.", k: "Captain! You're standing in my line of fire!", r: 'Who parked another cannon in my line of fire?' };
export const CLEAR = ['Nothing in my way. Oh, this will be good.', 'A clear line of fire. Finally!'];
/** pairs: who is a classic pair already has a line of its own in bonds.js */
export const banterClips = old => [
  ...Object.keys(MOURN).flatMap(k => [...'abcdefgh'].filter(f => f !== k[1] && old[k[0]][k[1]] !== f).map(f => [`mate_${k}${f}`, `${CALL[k[0] + f]}! ${MOURN[k]}`, k])), ...[['praise', PRAISE], ['thx', THANKS], ['pal', PAL], ['aye', AYE], ['lone', LONE]].flatMap(([n, L]) => Object.keys(L).map(k => [`${n}_${k}`, L[k], k])),
  ...Object.keys(LOVE).map(f => [`love_wk_${f}`, LOVE[f], 'wk']), ...Object.keys(LOSS.wk).map(f => [`loss_wk_${f}`, LOSS.wk[f], 'wk']), ...['wq', 'bk', 'bq'].map(k => [`loss_${k}`, LOSS[k], k + '!']), ...Object.keys(BLOCKED).map(k => [`block_wr_${k}`, BLOCKED[k], 'wr']), ...CLEAR.map((t, i) => [`clear_wr${i + 1}`, t, 'wr'])];
