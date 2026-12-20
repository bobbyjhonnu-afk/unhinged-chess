'use strict';
/* ---------- unhinged content ---------- */
const LINES={
  capture:[
    'VIOLENCE! The {piece} is gone forever.',
    'RIP {piece}. It had a family.',
    'That {piece} just got evicted.',
    'BRUTAL. Somewhere, a {piece} funeral is happening.',
    'The {piece} has been deleted from existence.',
    "That's one less {piece} in the world. How does that make you feel?"
  ],
  check:[
    'CHECK! The king is having a bad day.',
    'The king would like to speak to your manager.',
    'CHECK. Somebody call an ambulance.',
    "The king is sweating. Look at him.",
    "CHECK! He's not okay."
  ],
  castle:[
    'CASTLING! The king runs away like a coward.',
    'The king hid behind a tower. Classic.',
    'Castled! That is technically legal and emotionally questionable.'
  ],
  promotion:[
    'PROMOTION! The pawn went to the gym and came back a QUEEN.',
    'That pawn is now a queen. Character development.',
    'A pawn just got promoted. It will not forget this.'
  ],
  ep:[
    'EN PASSANT! The most illegal-looking legal move in history.',
    "EN PASSANT! Google it. I'll wait."
  ],
  mate:[
    'CHECKMATE! The king has been eliminated. His reign was mid.',
    'CHECKMATE! Somebody get this king a therapist.',
    "CHECKMATE! That's it. Game over. Go touch grass."
  ],
  stale:[
    'STALEMATE. Nobody wins. Everybody is disappointed.',
    'Stalemate. The most awkward way to end a fight.'
  ],
  king:[
    'Somebody just picked up the king and walked off with him.',
    'The king has been kidnapped. No ransom was requested.',
    'That is not legal. That is a king-napping.'
  ],
  free:[
    'Free mode: rules are a suggestion.',
    'You moved that piece like nobody was watching. Nobody was.',
    'Illegal move? I did not see anything.',
    'The chess police have been notified. They are not coming.'
  ],
  move:[
    'A bold move. Probably.',
    "Interesting. I have no idea if that's good.",
    "The plot thickens. Or maybe it's just the mold.",
    "I've seen better. I've seen worse. Mostly worse.",
    "That's chess, baby!",
    'Somewhere, a grandmaster just felt a chill.',
    'The board is judging you.'
  ]
};
const TAUNTS={
  p:["I am small but I have dreams.","One day I'll be a queen. You'll see.","I'm just a little guy. Leave me alone."],
  n:["NEIGH. I mean... hi.","The horse is feeling violent today.","I move in an L. I don't make the rules. I do make the rules.","Clip clop. Fear me."],
  b:["Forgive me, for I am about to sin.","I only walk diagonally. Like a weirdo.","Blessed be this little tower with a hat."],
  r:["I am a tower. I have opinions.","CASTLE TIME. Rawr.","I go in straight lines. No detours."],
  q:["Bow before me.","I can move anywhere. Literally anywhere.","I am the main character."],
  k:["I am the king. I do not run. (I am running.)","Don't talk to me. I'm busy being important.","I'm surrounded by idiots."]
};
const EVENTS=[
  {name:'shake',line:'UNHINGED EVENT: The board is having a tantrum.',fn:()=>shake()},
  {name:'rain',line:"UNHINGED EVENT: It's raining nonsense!",fn:()=>rain()},
  {name:'invert',line:"UNHINGED EVENT: Colors?? Who needs 'em.",fn:()=>invert()},
  {name:'spin',line:'UNHINGED EVENT: Board goes brrrrr.',fn:()=>spin()},
  {name:'ducks',line:'UNHINGED EVENT: DUCK PARADE!',fn:()=>duckParade()},
  {name:'labsodsid',line:'UNHINGED EVENT: LABSODSID HAS ARRIVED. LABSODSID EXISTS.',fn:()=>labsodsid()}
];
const VERDICTS={
  brilliant:{label:'BRILLIANT!!!',cls:'brilliant',gain:18,sfx:'brilliant',lines:[
    'BRILLIANT!!! A genius! Somewhere a grandmaster fainted.',
    'BRILLIANT!!! How did you even see that?',
    'BRILLIANT!!! The chess gods are clapping.'
  ]},
  blunder:{label:'BLUNDER!!!',cls:'blunder',gain:10,sfx:'blunder',lines:[
    'BLUNDER!!! Oh no. Oh no no no.',
    'BLUNDER!!! That was a war crime against chess.',
    'BLUNDER!!! Even the duck is embarrassed for you.'
  ]},
  inaccuracy:{label:'INACCURACY',cls:'meh',gain:2,sfx:'move',lines:[
    'Hmm. That was a bit silly.',
    'Inaccuracy. Not terrible. Not great.'
  ]},
  nice:{label:'NICE MOVE',cls:'nice',gain:6,sfx:'move',lines:[
    'Nice move! Suspiciously competent.',
    'Good move. Who taught you that?'
  ]}
};
const FREE_LABELS=['FREE MOVE','LAWFUL? NO. FUN? YES.','ILLEGAL! (not really)','THE RULES ARE A SUGGESTION','CHAOS APPROVED'];
const LAB_LINES=[
  'LABSODSID EXISTS.',
  'LABSODSID WAS HERE.',
  'You called. LABSODSID answers.',
  'LABSODSID sees all. LABSODSID judges none.',
  'LABSODSID says: the pawns are lying.'
];
