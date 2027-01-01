// Who everybody is. Pawns are people: one name, one face (crew.js), one voice and one temper for each file, a to h.
// say: funny, angry, confident, funny. lift: what they say when you keep picking them up. Clips: quips/s_<w|b>p<a-h><1-6>.mp3
export const CREW = {
  w: [
    { name: 'Barnacle Bill', say: ["I've been dead twice. Didn't care for it.", 'Forty years at sea, and they still put me in front!', "I've buried better navies than this one.", 'My knees can smell a storm. So can everyone else.'], lift: ['Easy! Bits of me come off!', 'Put me down, sonny, before I crumble.'] },
    { name: 'Tiny Tom', say: ['Tom hungry. Is that bishop made of ham?', 'Who touched Tom\'s sandwich? WHO?', 'Tom not scared. Tom is the scary thing.', 'Tom count to eight once. Very proud day.'], lift: ['Again! Again! Go higher!', 'Tom getting dizzy. Tom might fall on you.'] },
    { name: 'Mad Meg', say: ['I named my knife Gerald. Gerald likes you.', "Stop staring at me, or I'll give you something to stare with!", 'Eight of them, one of me. Poor things.', "I'm not mad. The parrot told me so."], lift: ['Hands! Or Gerald gets involved.', 'Do that again. Go on. I dare you.'] },
    { name: 'Grim', say: ['I had a dream about you. You were not in all of it.', 'I hate mornings. I hate evenings. I hate that horse.', 'They will scream. They always scream.', 'I tried smiling once. Three men fainted.'], lift: ['Your hand is warm. I do not like it.', 'I know where you sleep.'] },
    { name: 'Lucky Jack', say: ['Careful with the face. It pays the bills.', "Who's been using my comb? This is war!", "Relax. I'll be a queen by supper.", 'I winked at their queen. I think she fainted.'], lift: ["Easy, mate. Buy me a drink first.", 'Mind the hair!'] },
    { name: 'Mouse', say: ["Is it too late to be a baker?", "Stop shoving! I'm already at the front!", "I can do this. I can do this. I can... who said boo?", "If anyone asks, I'm a barrel."], lift: ['Oh no. Oh no. Where are we going?', "I'll just close my eyes."] },
    { name: 'Red Rory', say: ["I'm not angry. This is just my face!", "Let me at 'em! Let me at 'em right now!", "One of me is worth ten of them!", "I punched a wave once. It started it!"], lift: ['Put me down and fight me!', "That's it! Hold my rum!"] },
    { name: 'Two-Teeth Pete', say: ["I've got two teeth, and they don't get on.", 'Who ate the last biscuit? It was load bearing!', "I've sunk three ships. Two were ours.", "I can't read, but I can bite."], lift: ["Oi! I'm ticklish!", 'Down, please. I left my stomach on the deck.'] }
  ],
  b: [
    { name: 'Percival', say: ['My father owns a castle. Not that one. A bigger one.', 'Who put a Percival in the front row? This is an outrage!', 'Observe, gentlemen. This is how a hero stands.', 'I shall be promoted any moment now. Any moment.'], lift: ['Unhand me! Do you know who my father is?', 'I am a gentleman, sir, not a biscuit!'] },
    { name: 'Old Wilkins', say: ['In my day, the board had sixty five squares.', 'Get off my square, you young hooligans!', 'I have outlived four kings and a great many pawns.', 'Is it lunch yet? It was lunch in eighteen hundred.'], lift: ['Gently, lad. I am mostly string.', 'Oh, up we go. I can see my house.'] },
    { name: 'Nervous Ned', say: ['Permission to hide behind the horse, sir?', 'That pirate keeps licking his knife! Make him stop!', 'I am brave. I am brave. Oh dear, I am not brave.', 'I have written to my mother. Twice. Today.'], lift: ['Is this a promotion, or a funeral?', "I think I'm going to be sick, sir."] },
    { name: 'Sergeant Stone', say: ['I ironed my socks. With my bare hands.', 'Straighten that line! You look like a dropped fork!', 'They shall not pass. I have not given them permission.', 'I smiled in June. It was a clerical error.'], lift: ['Is that a salute? No? Then put me down.', 'I will be writing this up. In triplicate.'] },
    { name: 'Dudley', say: ['Is that a real pirate? This is the best day ever!', "It's Dudley! Not Deadly! Dudley!", 'Pick me! Pick me! I read the whole manual!', 'I brought sandwiches for both sides!'], lift: ['Ooh! Am I going somewhere?', 'Are we practising? I love practising!'] },
    { name: 'Hugh the Poet', say: ['Roses are red. So is the deck. Oh dear.', 'You cannot rhyme with cutlass! I have tried! It is barbaric!', 'History will remember me. I am writing it myself.', 'What a lovely moon to be stabbed under.'], lift: ['I soar! Like a rather damp swan.', 'You have ruined my second verse.'] },
    { name: 'Private Bob', say: ['I am Bob. A man. With a normal moustache.', 'For the last time, it is not glued on!', 'Anything those men can do, I can do in heels.', 'I do enjoy man things. Such as beef.'], lift: ['Careful! You will knock my moustache off!', 'Do not look too closely, please.'] },
    { name: 'Boston', say: ["I'm from Boston. It's a long story.", "You threw out the tea? That was good tea!", "Relax, fellas. I've switched sides before.", 'Honestly? The pirates have better snacks.'], lift: ['Whoa! Easy on the merchandise!', 'Hey, hey! Is this covered by my contract?'] }
  ]
};
/** Everyone else, in the voices they already have. Clips: s_<piece>_say<n>.mp3 */
export const COURT = {
  wk: ["I've lost a ship, an eye and three wives. I only miss the ship.", 'Get that powdered poodle off my ocean!', 'I already won this. They just haven\'t noticed.'],
  wq: ['So many sailors, so little rope.', 'Somebody scuffed my boots. Somebody dies.', "Don't blink, boys. I'm the last thing you'll see."],
  wb: ['The skull says hello. The skull is a liar.', 'Who moved my bones? I had them in order!', 'I have seen the end. You will not like it.'],
  wn: ['The horse wants a raise. So do I.', "Quit shovin'! She bites!", "We don't go around. We go over."],
  wr: ["It's damp in here, and the cannon snores.", 'Who parked a bishop in my line of fire?', 'Give me one straight line. Just one.'],
  bk: ['My wig has its own cabin.', 'Who let pirates on my ocean?', 'Britannia rules the waves. I merely supervise.'],
  bq: ['One could murder a biscuit.', 'That pirate woman is wearing my shade of red!', 'We have never lost. We simply stop counting.'],
  bb: ['I have a map. It is mostly tea stains.', 'Discipline! Or I shall raise an eyebrow!', 'Everything is going precisely to plan.'],
  bn: ['He has eaten my orders again.', 'Mud! On a white horse! Savages!', 'I ride at dawn. After breakfast. Ish.'],
  br: ['Somebody has left a window open.', 'No, you may not use the cannon as a bin!', 'I have not moved in an hour. Magnificent.']
};
