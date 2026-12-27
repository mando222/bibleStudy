import type { CourseDay } from './types'

/** John 1:1–18, learning the letters along the way. */
export const days01to08: CourseDay[] = [
  {
    day: 1,
    title: 'In the beginning',
    letters: 'α γ ε η θ ι κ λ ν ο π ρ σ τ χ',
    notes: [
      { text: 'Today you will read a whole verse of the New Testament in Greek. These fifteen letters are all it needs. Say each sound aloud once and move on. The reading will fix them in your memory better than staring at a chart.' },
      { text: 'A few letters look like English ones but sound different: ν is n, ρ is r, η is a long e, and χ is the kh in “loch”. The letter σ is written ς when it ends a word.' },
      { text: 'The marks above the letters help you say the word. A mark that opens to the right, as in ὁ, adds an h: “ho”. One that opens to the left, as in ἐν, adds nothing: “en”. The other marks show which part of the word to stress. The tiny ι under a letter, as in ἀρχῇ, is silent.' },
      {
        text: 'Two small words carry this verse. Watch for them.',
        examples: [['ὁ λόγος', 'the word'], ['ἦν', 'was, he was']]
      },
      {
        text: 'Greek does not depend on word order the way English does. In the last line θεός comes first, but ὁ marks λόγος as the one being talked about. So we say “the Word was God”.',
        examples: [['θεὸς ἦν ὁ λόγος', 'the Word was God']]
      }
    ],
    words: [
      'G1722|ἐν|in', 'G746|ἀρχή|beginning', 'G1510|εἰμί|to be', 'G3588|ὁ|the', 'G3056|λόγος|word',
      'G2532|καί|and', 'G4314|πρός|to, with', 'G2316|θεός|God'
    ],
    lines: {
      'John.1.1': ['5 In the beginning was the Word,', '7 and the Word was with God,', '5 and the Word was God.']
    },
    say: { 'John.1.1': ['en archē ēn ho logos', 'kai ho logos ēn pros ton theon', 'kai theos ēn ho logos'] },
    check: [
      ['Which letter makes the sound r?', 'ρ', 'π', 'ν', 'γ'],
      ['How do you say ὁ?', 'ho', 'o', 'os', 'on'],
      ['In θεὸς ἦν ὁ λόγος, which word marks the one being talked about?', 'ὁ', 'ἦν', 'θεὸς']
    ]
  },
  {
    day: 2,
    title: 'All things through him',
    letters: 'δ υ ω',
    notes: [
      { text: 'Three more letters today. The letter υ often joins the vowel in front of it. Together ου sounds like the oo in “food”, and αυ like the ow in “cow”.' },
      {
        text: 'οὗτος points back to someone already mentioned. It means “this one”, and in a story we often just say “he”.',
        examples: [['οὗτος ἦν', 'he was, this one was']]
      },
      {
        text: 'Some short words drop their last vowel when the next word starts with one. διά becomes δι᾽. Notice that αὐτοῦ, “him”, looks the same after both of these words.',
        examples: [['δι᾽ αὐτοῦ', 'through him'], ['χωρὶς αὐτοῦ', 'without him']]
      },
      {
        text: 'ἐγένετο and γέγονεν come from one verb. The first tells you that something happened. The second tells you that it has happened and is still so. For now, just learn to recognize them.',
        examples: [['ἐγένετο', 'came to be'], ['γέγονεν', 'has come to be']]
      }
    ],
    words: [
      'G3778|οὗτος|this, he', 'G3956|πᾶς|all, every', 'G1223|διά|through, because of', 'G846|αὐτός|he, she, it',
      'G1096|γίνομαι|to become, come to be', 'G5565|χωρίς|without', 'G3761|οὐδέ|nor, not even', 'G1520|εἷς|one',
      'G3739|ὅς|who, which'
    ],
    lines: {
      'John.1.2': ['4 He was in the beginning', '3 with God.'],
      'John.1.3': [
        '4 All things came to be through him,', '3 and without him', '3 not even one thing came to be',
        '2 that has come to be.'
      ]
    },
    say: {
      'John.1.2': ['houtos ēn en archē', 'pros ton theon'],
      'John.1.3': ['panta di autou egeneto', 'kai chōris autou', 'egeneto oude hen', 'ho gegonen']
    },
    check: [
      ['What does δι᾽ αὐτοῦ mean?', 'through him', 'without him', 'with God', 'in him'],
      ['Which word means “without”?', 'χωρίς', 'διά', 'πρός', 'ἐν'],
      ['How does ου sound?', 'like oo in “food”', 'like ow in “cow”', 'like o in “hot”']
    ]
  },
  {
    day: 3,
    title: 'Light in the darkness',
    letters: 'β ζ μ ξ φ ψ',
    notes: [
      { text: 'These six complete the alphabet. You will meet β, ζ and φ today, and the others soon. You can now read any word in the New Testament aloud, even one you have never seen.' },
      {
        text: 'Greek has three basic words for “the”. Each noun always keeps to one of them, so it helps to learn the two together.',
        examples: [['ὁ λόγος', 'the word'], ['ἡ ζωή', 'the life'], ['τὸ φῶς', 'the light']]
      },
      {
        text: 'Words change their endings to show what they are doing. After ἐν, “in”, you will see endings with a small ι underneath.',
        examples: [['ἐν ἀρχῇ', 'in the beginning'], ['ἐν αὐτῷ', 'in him'], ['ἐν τῇ σκοτίᾳ', 'in the darkness']]
      },
      {
        text: 'The ending -ων means “of” more than one.',
        examples: [['τὸ φῶς τῶν ἀνθρώπων', 'the light of people']]
      }
    ],
    words: [
      'G2222|ζωή|life', 'G5457|φῶς|light', 'G444|ἄνθρωπος|person, man', 'G4653|σκοτία|darkness', 'G5316|φαίνω|to shine',
      'G3756|οὐ|not'
    ],
    met: ['G2638|καταλαμβάνω|to take hold of, overcome'],
    lines: {
      'John.1.4': ['4 In him was life,', '4 and the life was', '4 the light of people.'],
      'John.1.5': ['3 And the light', '4 shines in the darkness,', '3 and the darkness', '3 did not overcome it.']
    },
    say: {
      'John.1.4': ['en autō zōē ēn', 'kai hē zōē ēn', 'to phōs tōn anthrōpōn'],
      'John.1.5': ['kai to phōs', 'en tē skotia phainei', 'kai hē skotia', 'auto ou katelaben']
    },
    compare: {
      ref: 'John.1.5',
      ask: 'κατέλαβεν can mean “took hold of” with the hand or with the mind. Which did each translation choose?'
    },
    check: [
      ['Which word for “the” goes with φῶς?', 'τό', 'ὁ', 'ἡ'],
      ['What does ἐν τῇ σκοτίᾳ mean?', 'in the darkness', 'of the darkness', 'the darkness', 'without darkness'],
      ['What does οὐ do in a sentence?', 'It says “not”', 'It asks a question', 'It means “the”']
    ]
  },
  {
    day: 4,
    title: 'A man sent from God',
    notes: [
      {
        text: 'ἵνα tells you why someone did something: “so that” or “in order to”. The verb after it usually has a long vowel, η or ω, near its end.',
        examples: [['ἵνα μαρτυρήσῃ', 'in order to testify'], ['ἵνα πάντες πιστεύσωσιν', 'so that all might believe']]
      },
      {
        text: 'You know τὸ φῶς, “the light”. After περί, “about”, the same word appears as τοῦ φωτός. Greek keeps the start of the word and changes the end.',
        examples: [['περὶ τοῦ φωτός', 'about the light']]
      },
      {
        text: 'οὐ becomes οὐκ before a vowel. Watch for ἀλλά, “but”, close behind it: not this, but that.',
        examples: [['οὐκ ἦν … ἀλλ᾽ ἵνα', 'he was not … but in order to']]
      },
      {
        text: 'Greek can leave out words that English needs. “A name to him, John” is how it says “his name was John”.',
        examples: [['ὄνομα αὐτῷ Ἰωάννης', 'his name was John']]
      }
    ],
    words: [
      'G649|ἀποστέλλω|to send', 'G3844|παρά|from, with, beside', 'G3686|ὄνομα|name', 'G2064|ἔρχομαι|to come, go',
      'G1519|εἰς|into, to', 'G3141|μαρτυρία|testimony', 'G2443|ἵνα|so that, in order to', 'G3140|μαρτυρέω|to testify',
      'G4012|περί|about', 'G4100|πιστεύω|to believe, trust', 'G1565|ἐκεῖνος|that one, he', 'G235|ἀλλά|but'
    ],
    met: ['G2491|Ἰωάννης|John'],
    lines: {
      'John.1.6': ['2 There came a man', '3 sent from God;', '3 his name was John.'],
      'John.1.7': [
        '2 He came', '2 for testimony,', '2 in order to testify', '3 about the light,', '3 so that all might believe',
        '2 through him.'
      ],
      'John.1.8': ['3 He was not', '2 the light,', '3 but came to testify', '3 about the light.']
    },
    check: [
      ['What does ἵνα tell you?', 'why something is done', 'where something happens', 'that something is false'],
      ['What does περὶ τοῦ φωτός mean?', 'about the light', 'into the light', 'the light', 'without light'],
      ['Which word means “but”?', 'ἀλλά', 'ἵνα', 'καί', 'εἰς']
    ]
  },
  {
    day: 5,
    title: 'The world did not know him',
    notes: [
      { text: 'In English, order tells you who does what: “the dog bit the man” is not “the man bit the dog”. In Greek the endings tell you, so the words can move around.' },
      {
        text: 'Here is one word in the four shapes you will see most. You do not have to memorize them. Come back whenever an ending puzzles you.',
        table: [
          ['Greek', 'The job it does'],
          ['ὁ κόσμος', 'the world does something'],
          ['τὸν κόσμον', 'something is done to the world'],
          ['τοῦ κόσμου', 'of the world'],
          ['τῷ κόσμῳ', 'to the world; after ἐν, in the world']
        ]
      },
      {
        text: 'So in the last line of today’s reading, ὁ κόσμος does the knowing and αὐτόν is the one who is not known.',
        examples: [['ὁ κόσμος αὐτὸν οὐκ ἔγνω', 'the world did not know him']]
      },
      {
        text: 'A describing word can follow its noun with a second “the”. It is just another way of saying “the true light”.',
        examples: [['τὸ φῶς τὸ ἀληθινόν', 'the true light']]
      },
      { text: 'Greek word lists give a verb in its “I” form, which usually ends in -ω: γινώσκω is really “I know”. This course puts “to know” on the card, as an English dictionary would.' }
    ],
    words: ['G228|ἀληθινός|true, real', 'G2889|κόσμος|world', 'G1097|γινώσκω|to know'],
    met: ['G5461|φωτίζω|to give light to'],
    lines: {
      'John.1.9': ['5 There was the true light', '4 that gives light to every person,', '4 coming into the world.'],
      'John.1.10': [
        '4 He was in the world,', '3 and the world', '3 came to be through him,', '3 and the world', '3 did not know him.'
      ]
    },
    compare: {
      ref: 'John.1.9',
      ask: 'Who is “coming into the world”: the light, or every person? The Greek allows both. See what each translation decided.'
    },
    check: [
      ['In ὁ κόσμος αὐτὸν οὐκ ἔγνω, who did not know?', 'the world', 'he', 'the light'],
      ['Which one shows something being done to the world?', 'τὸν κόσμον', 'ὁ κόσμος', 'τῷ κόσμῳ', 'τοῦ κόσμου'],
      ['What does τὸ φῶς τὸ ἀληθινόν mean?', 'the true light', 'the light is coming', 'the light of the world']
    ]
  },
  {
    day: 6,
    title: 'Children of God',
    notes: [
      {
        text: '“The” has a plural for each of its three kinds: οἱ, αἱ and τά. Today ἴδιος, “one’s own”, appears both ways: τὰ ἴδια is a person’s own things or home, and οἱ ἴδιοι is his own people.',
        examples: [['τὰ ἴδια', 'his own home'], ['οἱ ἴδιοι', 'his own people']]
      },
      {
        text: 'Many past verbs begin with an extra ἐ-. The ending then tells you who acted.',
        examples: [['ἔδωκεν', 'he gave'], ['ἔλαβον', 'they received'], ['ἐγένετο', 'it came to be']]
      },
      {
        text: 'δέ means “but” or “and”, and marks the next step in the thought. It never comes first in its sentence, so read the word before it and then add “but”.',
        examples: [['ὅσοι δέ', 'but as many as']]
      },
      {
        text: 'ἐκ means “out of” or “from”. Before a vowel it is ἐξ.',
        examples: [['ἐκ θεοῦ', 'from God'], ['ἐξ αἱμάτων', 'from blood']]
      }
    ],
    words: [
      'G2398|ἴδιος|one’s own', 'G3880|παραλαμβάνω|to receive, take along', 'G3745|ὅσος|as many as, all who',
      'G1161|δέ|but, and', 'G2983|λαμβάνω|to take, receive', 'G1325|δίδωμι|to give', 'G1849|ἐξουσία|authority, right',
      'G5043|τέκνον|child', 'G1537|ἐκ|out of, from', 'G129|αἷμα|blood', 'G2307|θέλημα|will', 'G4561|σάρξ|flesh',
      'G435|ἀνήρ|man, husband', 'G1080|γεννάω|to father, give birth to'
    ],
    lines: {
      'John.1.11': ['4 He came to his own home,', '3 and his own people', '3 did not receive him.'],
      'John.1.12': [
        '4 But to all who did receive him', '3 he gave the right', '3 to become children of God,',
        '2 to those who believe', '4 in his name,'
      ],
      'John.1.13': [
        '4 who, not from blood', '4 nor from the will of the flesh', '4 nor from the will of a man', '3 but from God',
        '1 were born.'
      ]
    },
    check: [
      ['What does an extra ἐ- at the front of a verb often tell you?', 'It is about the past', 'It is a question', 'It is about the future'],
      ['What does τέκνα θεοῦ mean?', 'children of God', 'the will of God', 'from God', 'his own people'],
      ['Where does δέ stand in its sentence?', 'after the first word', 'at the very start', 'at the end']
    ]
  },
  {
    day: 7,
    title: 'The Word became flesh',
    notes: [
      {
        text: 'A verb ending in -μεν or -μεθα means “we”. You will see these two endings on almost every line of 1 John.',
        examples: [['ἐθεασάμεθα', 'we saw']]
      },
      {
        text: 'αὐτοῦ after a noun means “his”, and μου means “my”. After some other words μου is simply “me”.',
        examples: [['τὴν δόξαν αὐτοῦ', 'his glory'], ['ὀπίσω μου', 'after me']]
      },
      {
        text: 'Greek can turn an action into a description of a person. Put ὁ in front and it means “the one who”.',
        examples: [['λέγων', 'saying'], ['ὁ ἐρχόμενος', 'the one who is coming']]
      },
      {
        text: 'Some verbs change completely in the past, like English “go” and “went”. λέγω is “I say”, but “I said” is εἶπον.',
        examples: [['λέγει', 'he says'], ['εἶπεν', 'he said']]
      },
      { text: 'ἐσκήνωσεν, “lived”, is built on the Greek word for a tent. John says that the Word pitched his tent among us.' }
    ],
    words: [
      'G3165|μου · ἡμεῖς|me, my · we, us', 'G2300|θεάομαι|to look at, see', 'G1391|δόξα|glory', 'G5613|ὡς|as, like',
      'G3439|μονογενής|only, one and only', 'G3962|πατήρ|father', 'G5485|χάρις|grace', 'G225|ἀλήθεια|truth',
      'G2896|κράζω|to cry out', 'G3004|λέγω|to say', 'G2036|εἶπον|to say (past)', 'G1715|ἔμπροσθεν|before, ahead of',
      'G3754|ὅτι|that, because', 'G4413|πρῶτος|first'
    ],
    met: ['G4637|σκηνόω|to live in a tent, dwell', 'G4134|πλήρης|full', 'G3694|ὀπίσω|after, behind'],
    lines: {
      'John.1.14': [
        '5 And the Word became flesh', '4 and lived among us,', '5 and we saw his glory,',
        '3 glory as of the one and only', '2 from the Father,', '4 full of grace and truth.'
      ],
      'John.1.15': [
        '4 John testifies about him', '3 and has cried out, saying,', '4 This was the one I spoke of:',
        '4 The one who is coming after me', '3 has come to be ahead of me,', '4 because he was before me.'
      ]
    },
    check: [
      ['Who is acting when a verb ends in -μεν or -μεθα?', 'we', 'he', 'they', 'I'],
      ['What does τὴν δόξαν αὐτοῦ mean?', 'his glory', 'my glory', 'the glory of the Father'],
      ['Which is the past of λέγω?', 'εἶπον', 'ἦλθεν', 'ἐγένετο', 'ἔλαβον']
    ]
  },
  {
    day: 8,
    title: 'Grace upon grace',
    notes: [
      {
        text: 'A -θη- near the end of a verb usually means the action is done to someone: “was given”, not “gave”.',
        examples: [['ἔδωκεν', 'he gave'], ['ἐδόθη', 'was given'], ['ἐγεννήθησαν', 'were born']]
      },
      {
        text: 'Verbs like γέγονεν and κέκραγεν repeat their first sound. They say that something has been done and its effect remains. ἑώρακεν, “has seen”, belongs with them, although it begins with a vowel.',
        examples: [['οὐδεὶς ἑώρακεν', 'no one has seen']]
      },
      {
        text: 'ἐλάβομεν already means “we received”. Adding ἡμεῖς gives the “we” extra weight.',
        examples: [['ἡμεῖς πάντες ἐλάβομεν', 'we have all received']]
      },
      { text: 'After today you will have read the whole opening of John’s Gospel, 252 words of Greek. Before you start tomorrow, read verses 1–18 once more with the English covered.' }
    ],
    words: [
      'G3551|νόμος|law', 'G2424|Ἰησοῦς|Jesus', 'G5547|Χριστός|Christ', 'G3762|οὐδείς|no one, nothing', 'G3708|ὁράω|to see',
      'G4455|πώποτε|ever'
    ],
    met: [
      'G4138|πλήρωμα|fullness', 'G473|ἀντί|in place of, upon', 'G3475|Μωϋσῆς|Moses', 'G2859|κόλπος|side, lap',
      'G1834|ἐξηγέομαι|to explain, make known'
    ],
    lines: {
      'John.1.16': ['5 For from his fullness', '3 we have all received,', '4 and grace upon grace.'],
      'John.1.17': ['6 For the law was given through Moses;', '5 grace and truth', '4 came through Jesus Christ.'],
      'John.1.18': [
        '4 No one has ever seen God;', '2 the only one, himself God,', '7 who is at the Father’s side,',
        '2 has made him known.'
      ]
    },
    compare: {
      ref: 'John.1.18',
      ask: 'Some manuscripts have υἱός, “Son”, where this text has θεός, “God”. Which does each translation follow?'
    },
    check: [
      ['What does ἐδόθη mean?', 'was given', 'he gave', 'we received', 'has seen'],
      ['What does οὐδεὶς ἑώρακεν mean?', 'no one has seen', 'we have seen', 'he did not know'],
      ['Which two words mean “through Moses”?', 'διὰ Μωϋσέως', 'ὁ νόμος', 'διὰ Ἰησοῦ']
    ]
  }
]
