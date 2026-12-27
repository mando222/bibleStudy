import type { CourseDay } from './types'

/** Short passages from John 1, 3, 14 and 15. */
export const days09to18: CourseDay[] = [
  {
    day: 9,
    title: 'Where are you staying?',
    notes: [
      {
        text: 'The end of a Greek verb tells you who is acting. You have seen most of these already. Here they are together.',
        table: [
          ['Greek', 'Who'],
          ['μένω', 'I stay'],
          ['μένεις', 'you stay (one person)'],
          ['μένει', 'he, she or it stays'],
          ['μένομεν', 'we stay'],
          ['μένετε', 'you stay (more than one)'],
          ['μένουσιν', 'they stay']
        ]
      },
      {
        text: 'The Greek question mark looks like our semicolon. A sentence that ends in ; is a question.',
        examples: [['τί ζητεῖτε;', 'what are you looking for?'], ['ποῦ μένεις;', 'where are you staying?']]
      },
      {
        text: 'The name Ἰησοῦς changes very little, so look at the word in front of it. After ἀκολουθέω, “to follow”, Greek uses the “to” form.',
        examples: [['ὁ Ἰησοῦς', 'Jesus (acting)'], ['τῷ Ἰησοῦ', 'to Jesus'], ['ἠκολούθησαν τῷ Ἰησοῦ', 'they followed Jesus']]
      },
      { text: 'When John tells a story he often slips into the present: “he says”, not “he said”. It makes the scene feel close.' }
    ],
    words: [
      'G3825|πάλιν|again', 'G2476|ἵστημι|to stand', 'G3101|μαθητής|disciple', 'G1417|δύο|two', 'G4043|περιπατέω|to walk',
      'G191|ἀκούω|to hear', 'G2980|λαλέω|to speak', 'G190|ἀκολουθέω|to follow', 'G5101|τίς|who? what?',
      'G2212|ζητέω|to look for, seek', 'G1320|διδάσκαλος|teacher', 'G4226|ποῦ|where?', 'G3306|μένω|to stay, remain'
    ],
    met: [
      'G1887|ἐπαύριον|the next day', 'G1689|ἐμβλέπω|to look at', 'G2396|ἴδε|look!', 'G286|ἀμνός|lamb',
      'G4762|στρέφω|to turn', 'G4461|ῥαββί|Rabbi', 'G3177|μεθερμηνεύω|to translate'
    ],
    lines: {
      'John.1.35': ['3 The next day again', '3 John was standing there', '6 and two of his disciples,'],
      'John.1.36': ['5 and looking at Jesus as he walked,', '1 he says,', '5 Look, the Lamb of God!'],
      'John.1.37': ['7 And the two disciples heard him speaking', '4 and followed Jesus.'],
      'John.1.38': [
        '4 Jesus turned', '4 and, seeing them following,', '2 says to them,', '2 What are you looking for?',
        '4 They said to him,', '1 Rabbi', '4 (which means Teacher),', '2 where are you staying?'
      ]
    },
    check: [
      ['Who is acting in μένετε?', 'you (more than one)', 'I', 'we', 'they'],
      ['What does ; mean in Greek?', 'The sentence is a question', 'The sentence goes on', 'Someone is shouting'],
      ['What does ποῦ μένεις; mean?', 'where are you staying?', 'who are you?', 'where is he staying?', 'what are you looking for?']
    ]
  },
  {
    day: 10,
    title: 'We have found the Messiah',
    notes: [
      {
        text: 'The verb “to be” is the one you will read most often. Learn to spot each part.',
        table: [
          ['Greek', 'Meaning'],
          ['εἰμί', 'I am'],
          ['εἶ', 'you are (one person)'],
          ['ἐστίν', 'he, she or it is'],
          ['ἐσμέν', 'we are'],
          ['ἐστέ', 'you are (more than one)'],
          ['εἰσίν', 'they are']
        ]
      },
      {
        text: 'οὖν means “so” or “then”. Like δέ, it never stands first in its sentence.',
        examples: [['ἦλθαν οὖν', 'so they came']]
      },
      {
        text: 'Many verbs about the future have a σ just before the ending. You can hear it inside ψ too, which is π and σ together.',
        examples: [['ὄψεσθε', 'you will see'], ['κληθήσῃ', 'you will be called']]
      },
      { text: 'The tenth hour is probably about four in the afternoon. People often counted the hours from sunrise.' }
    ],
    words: [
      'G3700|ὄψομαι|will see', 'G3767|οὖν|so, then', 'G1492|εἶδον|to see (past)', 'G2250|ἡμέρα|day', 'G5610|ὥρα|hour',
      'G80|ἀδελφός|brother', 'G2147|εὑρίσκω|to find', 'G71|ἄγω|to lead, bring', 'G4771|σύ · ὑμεῖς|you', 'G5207|υἱός|son',
      'G2564|καλέω|to call'
    ],
    met: [
      'G1182|δέκατος|tenth', 'G406|Ἀνδρέας|Andrew', 'G4613|Σίμων|Simon', 'G4074|Πέτρος|Peter', 'G3323|Μεσσίας|Messiah',
      'G2786|Κηφᾶς|Cephas', 'G2059|ἑρμηνεύω|to translate'
    ],
    lines: {
      'John.1.39': [
        '2 He says to them,', '3 Come, and you will see.', '4 So they came and saw', '2 where he was staying,',
        '4 and they stayed with him', '3 that day.', '4 It was about the tenth hour.'
      ],
      'John.1.40': [
        '6 Andrew, Simon Peter’s brother, was', '4 one of the two', '4 who had heard John', '3 and followed him.'
      ],
      'John.1.41': [
        '3 First he finds', '5 his own brother Simon', '3 and says to him,', '3 We have found the Messiah',
        '4 (which means Christ).'
      ],
      'John.1.42': [
        '5 He brought him to Jesus.', '5 Jesus looked at him and said,', '6 You are Simon, the son of John.',
        '3 You will be called Cephas', '3 (which means Peter).'
      ]
    },
    check: [
      ['What does σὺ εἶ mean?', 'you are', 'I am', 'he is', 'we are'],
      ['What does εὑρήκαμεν mean?', 'we have found', 'he finds', 'you will see', 'they came'],
      ['Which word means “so” or “then”?', 'οὖν', 'οὐκ', 'ὅτι', 'ὡς']
    ]
  },
  {
    day: 11,
    title: 'God loved the world',
    notes: [
      {
        text: 'You will see this pattern again and again, above all in 1 John. πᾶς ὁ with a describing verb means “everyone who”.',
        examples: [['πᾶς ὁ πιστεύων', 'everyone who believes'], ['ὁ πιστεύων', 'the one who believes']]
      },
      {
        text: 'Greek has two words for “not”. οὐ goes with plain facts. μή goes with aims, wishes, commands and descriptions.',
        examples: [['οὐ γὰρ ἀπέστειλεν', 'for he did not send'], ['ἵνα … μὴ ἀπόληται', 'so that … should not perish']]
      },
      {
        text: 'γάρ, “for”, gives a reason. It is another word that never stands first.',
        examples: [['οὕτως γάρ', 'for in this way']]
      },
      {
        text: 'Look at the two jobs that κόσμος does in verse 17. First God might judge it, then it is saved.',
        examples: [['ἵνα κρίνῃ τὸν κόσμον', 'to judge the world'], ['ἵνα σωθῇ ὁ κόσμος', 'so that the world might be saved']]
      }
    ],
    words: [
      'G3779|οὕτως|in this way, so', 'G1063|γάρ|for', 'G25|ἀγαπάω|to love', 'G5620|ὥστε|so that, and so', 'G3361|μή|not',
      'G622|ἀπόλλυμι|to destroy, perish', 'G2192|ἔχω|to have', 'G166|αἰώνιος|eternal', 'G2919|κρίνω|to judge',
      'G4982|σώζω|to save'
    ],
    lines: {
      'John.3.16': [
        '7 For this is how God loved the world:', '6 he gave his one and only Son,', '6 so that everyone who believes in him',
        '2 should not perish', '4 but have eternal life.'
      ],
      'John.3.17': [
        '7 For God did not send the Son', '3 into the world', '4 to judge the world,', '5 but so that the world might be saved',
        '2 through him.'
      ]
    },
    compare: {
      ref: 'John.3.16',
      ask: 'οὕτως usually means “in this way”. Does each translation tell you how God loved, or how much?'
    },
    check: [
      ['What does πᾶς ὁ πιστεύων mean?', 'everyone who believes', 'he believed everything', 'believe, all of you'],
      ['Which word for “not” goes with ἵνα?', 'μή', 'οὐ', 'οὐκ', 'οὐδέ'],
      ['In ἵνα σωθῇ ὁ κόσμος, what happens to the world?', 'It is saved', 'It is judged', 'It is sent', 'It is loved']
    ]
  },
  {
    day: 12,
    title: 'Light and judgment',
    notes: [
      {
        text: 'Words often come in families. Once you know κρίνω, “I judge”, the rest of the family is easy to recognize.',
        examples: [
          ['κρίνεται', 'is judged'],
          ['κέκριται', 'has been judged'],
          ['ἡ κρίσις', 'the judgment']
        ]
      },
      {
        text: 'Look closely at the first letter. αὕτη, with the h sound, means “this”. αὐτή, without it, means “she”. The h version belongs with οὗτος.',
        examples: [['αὕτη ἐστὶν ἡ κρίσις', 'this is the judgment']]
      },
      {
        text: '-σαν at the end of a past verb means “they”.',
        examples: [['ἠγάπησεν', 'he loved'], ['ἠγάπησαν', 'they loved']]
      },
      {
        text: 'Greek treats a group of things as one lump, so τὰ ἔργα, “the works”, goes with ἦν, “was”.',
        examples: [['ἦν … πονηρὰ τὰ ἔργα', 'the works were evil']]
      }
    ],
    words: [
      'G2235|ἤδη|already, now', 'G2920|κρίσις|judgment', 'G3123|μᾶλλον|rather, more', 'G4655|σκότος|darkness',
      'G2228|ἤ|or, than', 'G4190|πονηρός|evil', 'G2041|ἔργον|work, deed'
    ],
    lines: {
      'John.3.18': [
        '4 The one who believes in him', '2 is not judged;', '4 but the one who does not believe', '2 has already been judged,',
        '3 because he has not believed', '3 in the name', '5 of the one and only Son of God.'
      ],
      'John.3.19': [
        '5 And this is the judgment:', '4 the light has come', '3 into the world,', '4 and people loved',
        '6 the darkness rather than the light,', '6 for their works were evil.'
      ]
    },
    check: [
      ['What does αὕτη mean?', 'this', 'she', 'him', 'their'],
      ['What does ἠγάπησαν mean?', 'they loved', 'he loved', 'we loved', 'he is loved'],
      ['What does μᾶλλον … ἤ mean?', 'rather … than', 'not … but', 'both … and']
    ]
  },
  {
    day: 13,
    title: 'Coming to the light',
    notes: [
      {
        text: 'Some verbs have an ε before the ending, and the two run together. That is why ποιέω, “I do”, shows up in these shapes.',
        table: [
          ['Greek', 'Meaning'],
          ['ποιῶ', 'I do'],
          ['ποιεῖ', 'he or she does'],
          ['ποιοῦμεν', 'we do'],
          ['ποιεῖτε', 'you do (more than one)'],
          ['ὁ ποιῶν', 'the one who does']
        ]
      },
      {
        text: 'You know that κρίνεται means “is judged”. A few common verbs always have these endings, but with an ordinary active meaning. ἔρχομαι is the one you will meet most.',
        examples: [['ἔρχομαι', 'I come'], ['ἔρχεται', 'he comes']]
      },
      {
        text: 'In Greek you can “do” the truth as well as speak it. Remember this phrase. It comes back in the first chapter of 1 John.',
        examples: [['ὁ ποιῶν τὴν ἀλήθειαν', 'the one who does the truth']]
      },
      { text: 'Today has only a few new words, so use the time to read all of John 3:16–21 again with the English covered.' }
    ],
    words: [
      'G4238|πράσσω|to do, practice', 'G3404|μισέω|to hate', 'G4160|ποιέω|to do, make', 'G5319|φανερόω|to reveal, show',
      'G2038|ἐργάζομαι|to work, do'
    ],
    met: ['G5337|φαῦλος|worthless, evil', 'G1651|ἐλέγχω|to expose, correct'],
    lines: {
      'John.3.20': [
        '5 For everyone who does evil things', '3 hates the light', '6 and does not come to the light,',
        '6 so that his works will not be exposed.'
      ],
      'John.3.21': [
        '5 But the one who does the truth', '4 comes to the light,', '5 so that his works may be seen,',
        '5 that they have been done in God.'
      ]
    },
    check: [
      ['What does ἔρχεται mean?', 'he comes', 'he is judged', 'I come', 'he does'],
      ['What does ὁ ποιῶν mean?', 'the one who does', 'we do', 'the work', 'he did'],
      ['What does μισεῖ τὸ φῶς mean?', 'hates the light', 'loves the light', 'comes to the light', 'is the light']
    ]
  },
  {
    day: 14,
    title: 'Do not be troubled',
    notes: [
      {
        text: '“We” and “you” differ by a single letter. ὑ- is “you”, and it is always more than one person here. ἡ- is “we”.',
        table: [
          ['We', 'You', 'The job it does'],
          ['ἡμεῖς', 'ὑμεῖς', 'we, you (acting)'],
          ['ἡμᾶς', 'ὑμᾶς', 'us, you (acted on)'],
          ['ἡμῶν', 'ὑμῶν', 'our, your'],
          ['ἡμῖν', 'ὑμῖν', 'to us, to you']
        ]
      },
      {
        text: 'Two words for “if”. ἐάν looks at something that may happen, and a long vowel follows in its verb. εἰ takes the matter as it stands.',
        examples: [['ἐὰν πορευθῶ', 'if I go'], ['εἰ δὲ μή', 'but if not']]
      },
      {
        text: 'οἶδα looks like a past form but means “I know”, now.',
        examples: [['οἴδατε τὴν ὁδόν', 'you know the way']]
      },
      {
        text: 'πιστεύετε can be a statement, “you believe”, or a request, “believe!”. Only the setting can tell you which.'
      }
    ],
    words: [
      'G2588|καρδία|heart', 'G1473|ἐγώ · ἐμέ|I · me', 'G3614|οἰκία|house', 'G4183|πολύς|much, many', 'G1487|εἰ|if',
      'G302|ἄν|would; -ever', 'G4198|πορεύομαι|to go, travel', 'G2090|ἑτοιμάζω|to prepare', 'G5117|τόπος|place',
      'G1437|ἐάν|if', 'G3699|ὅπου|where', 'G5217|ὑπάγω|to go away', 'G6063|οἶδα|to know', 'G3598|ὁδός|way, road'
    ],
    met: ['G5015|ταράσσω|to trouble, stir up', 'G3438|μονή|room, place to stay'],
    lines: {
      'John.14.1': ['5 Do not let your heart be troubled.', '4 Believe in God,', '4 and believe in me.'],
      'John.14.2': [
        '6 In my Father’s house', '3 there are many rooms.', '3 If it were not so,', '3 I would have told you;',
        '2 for I am going', '3 to prepare a place for you.'
      ],
      'John.14.3': [
        '3 And if I go', '4 and prepare a place for you,', '2 I am coming again', '5 and will take you to myself,',
        '4 so that where I am', '3 you may be too.'
      ],
      'John.14.4': ['4 And where I am going,', '3 you know the way.']
    },
    compare: {
      ref: 'John.14.1',
      ask: 'πιστεύετε comes twice. Which translations read it as “you believe”, and which as “believe!”?'
    },
    check: [
      ['What does ὑμῖν mean?', 'to you', 'to us', 'our', 'you (acted on)'],
      ['Which word means “if”, about something that may happen?', 'ἐάν', 'ἵνα', 'ὅπου', 'ὅτι'],
      ['What does οἴδατε τὴν ὁδόν mean?', 'you know the way', 'we saw the way', 'I am the way', 'if you know the way']
    ]
  },
  {
    day: 15,
    title: 'The way, the truth and the life',
    notes: [
      {
        text: 'εἰμί already means “I am”. Jesus puts ἐγώ in front of it, which puts the weight on “I”.',
        examples: [['ἐγώ εἰμι ἡ ὁδός', 'I am the way']]
      },
      {
        text: 'εἰ μή is “if not”. After “no one” or “nothing” we say “except”.',
        examples: [['εἰ μὴ δι᾽ ἐμοῦ', 'except through me']]
      },
      {
        text: 'Here is one verb, γινώσκω, in the shapes you have met. The core γν stays.',
        table: [
          ['Greek', 'Meaning'],
          ['γινώσκετε', 'you know'],
          ['ἐγνώκατε', 'you have come to know'],
          ['γνώσεσθε', 'you will know'],
          ['ἔγνω', 'he, she or it knew']
        ]
      },
      {
        text: 'Verbs ending in -αι after words like “can” or “going” mean “to do something”.',
        examples: [['ἑτοιμάσαι', 'to prepare'], ['εἰδέναι', 'to know'], ['γενέσθαι', 'to become']]
      }
    ],
    words: [
      'G2962|κύριος|lord, master', 'G4459|πῶς|how?', 'G1410|δύναμαι|to be able, can', 'G575|ἀπό|from', 'G737|ἄρτι|now'
    ],
    met: ['G2381|Θωμᾶς|Thomas'],
    lines: {
      'John.14.5': [
        '3 Thomas says to him,', '5 Lord, we do not know where you are going.', '2 How can we', '3 know the way?'
      ],
      'John.14.6': [
        '4 Jesus says to him,', '2 I am', '8 the way and the truth and the life.', '5 No one comes to the Father',
        '4 except through me.'
      ],
      'John.14.7': [
        '3 If you have come to know me,', '5 you will know my Father too.', '3 And from now on', '2 you know him',
        '3 and have seen him.'
      ]
    },
    compare: {
      ref: 'John.14.7',
      ask: 'Manuscripts differ here. Some have “if you have known me”, others “if you had known me”. Which does each translation follow?'
    },
    check: [
      ['What does εἰ μή mean after οὐδείς?', 'except', 'because', 'in order to', 'if only'],
      ['What does γνώσεσθε mean?', 'you will know', 'you know', 'he knew', 'to know'],
      ['What does πῶς δυνάμεθα mean?', 'how can we?', 'where are we?', 'who can?', 'we are able']
    ]
  },
  {
    day: 16,
    title: 'Show us the Father',
    notes: [
      {
        text: 'διά has two meanings, and the shape of the next word tells you which.',
        examples: [['δι᾽ ἐμοῦ', 'through me'], ['διὰ τὰ ἔργα', 'because of the works']]
      },
      {
        text: 'μετά before a word like ὑμῶν means “with”. It shortens to μετ᾽, or to μεθ᾽ before an h sound.',
        examples: [['μεθ᾽ ὑμῶν', 'with you'], ['μετ᾽ αὐτοῦ', 'with him']]
      },
      {
        text: 'The ending -σον asks one person to do something. δεῖξον has the σ hidden in ξ, which is κ and σ together.',
        examples: [['δεῖξον ἡμῖν', 'show us']]
      },
      {
        text: 'A question that begins with οὐ expects the answer “yes”.',
        examples: [['οὐ πιστεύεις ὅτι …;', 'do you not believe that …?']]
      }
    ],
    words: ['G1166|δεικνύω|to show', 'G5550|χρόνος|time', 'G3326|μετά|with, after', 'G4487|ῥῆμα|word, saying'],
    met: ['G5376|Φίλιππος|Philip', 'G714|ἀρκέω|to be enough', 'G5118|τοσοῦτος|so much, so long'],
    lines: {
      'John.14.8': ['3 Philip says to him,', '5 Lord, show us the Father,', '3 and that is enough for us.'],
      'John.14.9': [
        '4 Jesus says to him,', '5 Have I been with you so long,', '5 and you have not known me, Philip?',
        '3 The one who has seen me', '3 has seen the Father.', '3 How can you say,', '4 Show us the Father?'
      ],
      'John.14.10': [
        '2 Do you not believe', '5 that I am in the Father', '6 and the Father is in me?', '6 The words that I say to you',
        '4 I do not speak on my own,', '6 but the Father who remains in me', '4 does his works.'
      ],
      'John.14.11': [
        '2 Believe me', '5 that I am in the Father', '5 and the Father is in me;', '3 but if not,',
        '5 believe because of the works themselves.'
      ]
    },
    check: [
      ['What does διὰ τὰ ἔργα mean?', 'because of the works', 'through the works', 'without the works', 'in the works'],
      ['What does μεθ᾽ ὑμῶν mean?', 'with you', 'after us', 'from you', 'without you'],
      ['What does ὁ ἑωρακὼς ἐμέ mean?', 'the one who has seen me', 'I have seen him', 'he will see me']
    ]
  },
  {
    day: 17,
    title: 'Remain in my love',
    notes: [
      {
        text: 'You can now sort out most past verbs. The front ἐ- or ἠ- says “past”, and the end says who.',
        table: [
          ['Greek', 'Meaning'],
          ['ἠγάπησα', 'I loved'],
          ['ἠγάπησας', 'you loved (one person)'],
          ['ἠγάπησεν', 'he or she loved'],
          ['ἠγαπήσαμεν', 'we loved'],
          ['ἠγαπήσατε', 'you loved (more than one)'],
          ['ἠγάπησαν', 'they loved']
        ]
      },
      {
        text: 'There are two ways to say “my”. The second one gives “my” more weight.',
        examples: [['ἡ ἀγάπη μου', 'my love'], ['ἡ ἀγάπη ἡ ἐμή', 'my own love']]
      },
      {
        text: 'You learned ἵνα as “so that”. It can also tell you what a command or a message says. Then “that” is enough.',
        examples: [['ἵνα ἀγαπᾶτε ἀλλήλους', 'that you love one another']]
      },
      { text: 'κἀγώ is καί and ἐγώ run together: “and I” or “I also”.' }
    ],
    words: [
      'G2531|καθώς|just as', 'G26|ἀγάπη|love', 'G1785|ἐντολή|commandment', 'G5083|τηρέω|to keep, guard', 'G5479|χαρά|joy',
      'G4137|πληρόω|to fill, fulfill', 'G240|ἀλλήλων|one another'
    ],
    met: ['|κἀγώ|and I, I also'],
    lines: {
      'John.15.9': ['5 As the Father has loved me,', '3 I also have loved you.', '6 Remain in my love.'],
      'John.15.10': [
        '5 If you keep my commandments,', '5 you will remain in my love,', '8 just as I have kept my Father’s commandments',
        '6 and remain in his love.'
      ],
      'John.15.11': [
        '3 I have spoken these things to you', '5 so that my joy', '3 may be in you', '5 and your joy may be made full.'
      ],
      'John.15.12': ['6 This is my commandment:', '3 that you love one another', '3 as I have loved you.']
    },
    check: [
      ['What does ἠγάπησα ὑμᾶς mean?', 'I loved you', 'you loved me', 'he loved us', 'we loved you'],
      ['What does ἀλλήλους mean?', 'one another', 'all people', 'others', 'themselves'],
      ['What is ἡ χαρὰ ὑμῶν?', 'your joy', 'our joy', 'my grace', 'your love']
    ]
  },
  {
    day: 18,
    title: 'You are my friends',
    notes: [
      {
        text: 'After a word like “greater”, Greek uses the “of” form where English says “than”.',
        examples: [['μείζονα ταύτης', 'greater than this']]
      },
      {
        text: 'τίς with its accent asks “who?” or “what?”. τις without one means “someone”.',
        examples: [['τί ποιεῖ;', 'what is he doing?'], ['ἵνα τις', 'that someone']]
      },
      {
        text: 'ἄν or ἐάν after “who” or “what” adds “-ever”.',
        examples: [['ὅ τι ἄν', 'whatever'], ['ὃς ἄν', 'whoever']]
      },
      { text: 'Tomorrow you start 1 John and read it from beginning to end. You have already met most of its words, because John uses the same ones again and again: life, light, truth, love, remain.' }
    ],
    words: [
      'G3173|μέγας|great', 'G5100|τις|someone, anyone', 'G5590|ψυχή|life, soul', 'G5087|τίθημι|to put, lay down',
      'G5228|ὑπέρ|for, on behalf of', 'G5384|φίλος|friend', 'G1401|δοῦλος|slave, servant', 'G2046|ἐρῶ · εἴρηκα|will say · have said',
      'G1586|ἐκλέγομαι|to choose', 'G2590|καρπός|fruit', 'G5342|φέρω|to carry, bear', 'G154|αἰτέω|to ask'
    ],
    met: ['G1781|ἐντέλλομαι|to command', 'G1107|γνωρίζω|to make known', '|οὐκέτι|no longer'],
    lines: {
      'John.15.13': [
        '3 Greater love than this', '2 no one has:', '6 that someone lay down his life', '4 for his friends.'
      ],
      'John.15.14': ['4 You are my friends', '2 if you do', '4 what I command you.'],
      'John.15.15': [
        '4 I no longer call you slaves,', '5 because the slave does not know', '5 what his master is doing.',
        '4 But I have called you friends,', '4 because everything that I heard', '4 from my Father', '2 I have made known to you.'
      ],
      'John.15.16': [
        '4 You did not choose me,', '4 but I chose you', '3 and appointed you', '3 so that you should go', '3 and bear fruit',
        '5 and your fruit should remain,', '7 so that whatever you ask the Father', '4 in my name,', '2 he may give you.'
      ],
      'John.15.17': ['3 These things I command you:', '3 that you love one another.']
    },
    check: [
      ['What does τις mean without an accent?', 'someone', 'who?', 'where?', 'this'],
      ['What does ὑμεῖς φίλοι μού ἐστε mean?', 'you are my friends', 'we are friends', 'my friends know you'],
      ['What does ὑπὲρ τῶν φίλων mean?', 'for the friends', 'with the friends', 'from the friends', 'greater than the friends']
    ]
  }
]
