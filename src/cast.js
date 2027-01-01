// Who everybody is. Pawns are people: one name, one face (crew.js), one voice and one temper for each file, a to h.
// say: funny, angry, confident, funny. lift: what they say when you keep poking them. Clips: quips/s_<w|b>p<a-h><1-4, 7-8>.mp3
export const CREW = {
  w: [
    { name: '"Old Dad" Fenwick', say: ["I've been dead twice. Didn't care for it.", 'Forty years at sea, and they still put me in front!', "I've buried better navies than this one.", 'My knees can smell a storm. So can everyone else.'], lift: ["Stop prodding me! Bits fall off!", "Poke me again and I'll crumble, sonny."] },
    { name: 'Tiny Gibbens', say: ['Gibbens hungry. Is that bishop made of ham?', 'Who touched Gibbens\'s sandwich? WHO?', 'Gibbens not scared. Gibbens is the scary thing.', 'Gibbens count to eight once. Very proud day.'], lift: ["Gibbens ticklish! Gibbens very ticklish!", "You poke Gibbens. Gibbens poke back. You not like it."] },
    { name: 'Mad Mary Read', say: ['I named my knife Gerald. Gerald likes you.', "Stop staring at me, or I'll give you something to stare with!", 'Eight of them, one of me. Poor things.', "I'm not mad. The parrot told me so."], lift: ["Poke me again, and Gerald pokes back.", "Fingers! Or Gerald gets involved."] },
    { name: 'Israel Hands', say: ['I had a dream about you. You were not in all of it.', 'I hate mornings. I hate evenings. I hate that horse.', 'They will scream. They always scream.', 'I tried smiling once. Three men fainted.'], lift: ["Your finger is warm. I do not like it.", "I know where that finger lives."] },
    { name: 'Dandy Will Fernon', say: ['Careful with the face. It pays the bills.', "Who's been using my comb? This is war!", "Relax. I'll be a queen by supper.", 'I winked at their queen. I think she fainted.'], lift: ["Easy, mate. Buy me a drink first.", "Mind the hair!"] },
    { name: 'Pip Morton', say: ["Is it too late to be a baker?", "Stop shoving! I'm already at the front!", "I can do this. I can do this. I can... who said boo?", "If anyone asks, I'm a barrel."], lift: ["Ah! Who's there? Who's poking?", "Please stop. I bruise like a peach."] },
    { name: 'Red Owen Roberts', say: ["I'm not angry. This is just my face!", "Let me at 'em! Let me at 'em right now!", "One of me is worth ten of them!", "I punched a wave once. It started it!"], lift: ["Poke me one more time! One more time!", "That's it! Hold my rum!"] },
    { name: 'Two-Teeth Tom Bourn', say: ["I've got two teeth, and they don't get on.", 'Who ate the last biscuit? It was load bearing!', "I've sunk three ships. Two were ours.", "I can't read, but I can bite."], lift: ["Oi! I'm ticklish!", "Careful where you poke. I bite. Slowly."] }
  ],
  b: [
    { name: 'Percival', say: ['My father owns a castle. Not that one. A bigger one.', 'Who put a Percival in the front row? This is an outrage!', 'Observe, gentlemen. This is how a hero stands.', 'I shall be promoted any moment now. Any moment.'], lift: ["Stop prodding me! Do you know who my father is?", "I am a gentleman, sir, not a biscuit!"] },
    { name: 'Old Wilkins', say: ['In my day, the board had sixty five squares.', 'Get off my square, you young hooligans!', 'I have outlived four kings and a great many pawns.', 'Is it lunch yet? It was lunch in eighteen hundred.'], lift: ["Gently, lad. I am mostly string.", "Who is tapping? Is it the tea?"] },
    { name: 'Nervous Ned', say: ['Permission to hide behind the horse, sir?', 'That pirate keeps licking his knife! Make him stop!', 'I am brave. I am brave. Oh dear, I am not brave.', 'I have written to my mother. Twice. Today.'], lift: ["Something poked me! Was it a ghost?", "Please stop poking me, sir. I feel quite sick."] },
    { name: 'Sergeant Stone', say: ['I ironed my socks. With my bare hands.', 'Straighten that line! You look like a dropped fork!', 'They shall not pass. I have not given them permission.', 'I smiled in June. It was a clerical error.'], lift: ["Remove that finger, or lose it.", "Poking a sergeant. I will be writing this up."] },
    { name: 'Dudley', say: ['Is that a real pirate? This is the best day ever!', "It's Dudley! Not Deadly! Dudley!", 'Pick me! Pick me! I read the whole manual!', 'I brought sandwiches for both sides!'], lift: ["Ooh! Do it again! That tickles!", "Are we playing tag? I love tag!"] },
    { name: 'Hugh the Poet', say: ['Roses are red. So is the deck. Oh dear.', 'You cannot rhyme with cutlass! I have tried! It is barbaric!', 'History will remember me. I am writing it myself.', 'What a lovely moon to be stabbed under.'], lift: ["Poked! By fate! Or possibly by you.", "You have ruined my second verse."] },
    { name: 'Private Bob', say: ['I am Bob. A man. With a normal moustache.', 'For the last time, it is not glued on!', 'Anything those men can do, I can do in heels.', 'I do enjoy man things. Such as beef.'], lift: ["Careful! You will knock my moustache off!", "Do not look too closely, please."] },
    { name: 'Boston', say: ["I'm from Boston. It's a long story.", "You threw out the tea? That was good tea!", "Relax, fellas. I've switched sides before.", 'Honestly? The pirates have better snacks.'], lift: ["Hey! You poke it, you bought it!", "Quit it, pal. I'm not a button."] }
  ]
};
/** Everyone else, in the voices they already have. Clips: s_<piece>_say<n>.mp3 */
export const COURT = {
  wk: ["I've lost a ship, an eye and three wives. I only miss the ship.", 'Get that powdered poodle off my ocean!', 'I already won this. They just haven\'t noticed.'],
  wq: ['So many sailors, so little rope.', 'Somebody scuffed my boots. Somebody dies.', "Don't blink, boys. I'm the last thing you'll see."],
  wb: ['The skull says hello. The skull is a liar.', 'Who moved my bones? I had them in order!', 'I have seen the end. You will not like it.'],
  wn: ['The horse wants a raise. So do I.', "Quit shovin'! She bites!", "We don't go around. We go over."],
  wr: ["It's damp in here, and the cannon snores.", null /* now names whoever is really there: banter.js BLOCKED */, 'Give me one straight line. Just one.'],
  bk: ['My wig has its own cabin.', 'Who let pirates on my ocean?', 'Britannia rules the waves. I merely supervise.'],
  bq: ['One could murder a biscuit. Or a duke.', 'That strumpet is wearing my shade of red.', 'Four husbands, three wars, and now this. I need a drink.'],
  bb: ['I have a map. It is mostly tea stains.', 'Discipline! Or I shall raise an eyebrow!', 'Everything is going precisely to plan.'],
  bn: ['He has eaten my orders again.', 'Mud! On a clean horse! Savages!', 'I ride at dawn. After breakfast. Ish.'],
  br: ['Somebody has left a window open.', 'No, you may not use the cannon as a bin!', 'I have not moved in an hour. Magnificent.']
};
