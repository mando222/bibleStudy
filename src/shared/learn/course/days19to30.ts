import type { CourseDay } from './types'

/** The whole of 1 John. */
export const days19to30: CourseDay[] = [
  {
    day: 19,
    title: 'What we have heard and seen',
    notes: [
      { text: 'You are now starting a whole book. 1 John begins with one long sentence, so do not worry if you feel lost in it. John lists what he heard, saw and touched, and only in verse 3 gets to his main verb: ἀπαγγέλλομεν, “we announce”.' },
      {
        text: 'Several verbs here say “we have …”. They end in -αμεν.',
        examples: [['ἑωράκαμεν', 'we have seen'], ['ἀκηκόαμεν', 'we have heard']]
      },
      {
        text: 'You met -θη- on day 8. It shows that something was done to someone or something.',
        examples: [['ἐφανερώθη', 'was revealed'], ['ἐδόθη', 'was given']]
      },
      {
        text: 'πρός can mean “with”, as it did in John’s first verse. Compare the two.',
        examples: [['ἦν πρὸς τὸν θεόν', 'was with God (John 1:1)'], ['ἦν πρὸς τὸν πατέρα', 'was with the Father (1 John 1:2)']]
      }
    ],
    words: [
      'G3788|ὀφθαλμός|eye', 'G5495|χείρ|hand', 'G518|ἀπαγγέλλω|to announce, report', 'G3748|ὅστις|who, which',
      'G2842|κοινωνία|fellowship, sharing', 'G1125|γράφω|to write'
    ],
    met: ['G5584|ψηλαφάω|to touch, feel'],
    lines: {
      '1John.1.1': [
        '4 What was from the beginning,', '2 what we have heard,', '5 what we have seen with our eyes,', '2 what we looked at',
        '5 and our hands touched,', '5 about the word of life:'
      ],
      '1John.1.2': [
        '4 and the life was revealed,', '4 and we have seen and testify', '3 and announce to you', '4 the eternal life',
        '5 that was with the Father', '3 and was revealed to us.'
      ],
      '1John.1.3': [
        '4 What we have seen and heard', '3 we announce to you too,', '5 so that you too may have fellowship', '2 with us.',
        '6 And our fellowship is', '3 with the Father', '7 and with his Son Jesus Christ.'
      ],
      '1John.1.4': ['4 And we write these things', '4 so that our joy', '2 may be full.']
    },
    compare: {
      ref: '1John.1.4',
      ask: 'Some manuscripts have ἡμῶν, “our joy”. Others have ὑμῶν, “your joy”. Which does each translation follow?'
    },
    check: [
      ['What does ἀκηκόαμεν mean?', 'we have heard', 'we announce', 'they heard', 'you have heard'],
      ['What does ἐφανερώθη mean?', 'was revealed', 'he revealed', 'we reveal', 'reveal it!'],
      ['What does μετὰ τοῦ πατρός mean?', 'with the Father', 'after the Father', 'from the Father', 'about the Father']
    ]
  },
  {
    day: 20,
    title: 'God is light',
    notes: [
      {
        text: 'Watch for ἐὰν εἴπωμεν, “if we say”. John uses it three times to test big claims. After ἐάν the o in the ending becomes long: -ομεν turns into -ωμεν.',
        examples: [['ἔχομεν', 'we have'], ['ἐὰν ὁμολογῶμεν', 'if we confess']]
      },
      {
        text: 'Two “no” words in one Greek sentence do not cancel out. They make the “no” stronger.',
        examples: [['σκοτία … οὐκ ἔστιν οὐδεμία', 'there is no darkness at all']]
      },
      {
        text: 'More word families. Learn one and you are halfway to the others.',
        examples: [
          ['ἡ ἁμαρτία', 'sin'],
          ['ἡμαρτήκαμεν', 'we have sinned'],
          ['ψευδόμεθα', 'we lie'],
          ['ὁ ψεύστης', 'the liar']
        ]
      }
    ],
    words: [
      'G5574|ψεύδομαι|to lie', 'G2511|καθαρίζω|to cleanse', 'G266|ἁμαρτία|sin', 'G1438|ἑαυτοῦ|himself, ourselves',
      'G4105|πλανάω|to deceive, lead astray', 'G3670|ὁμολογέω|to confess', 'G4103|πιστός|faithful',
      'G1342|δίκαιος|righteous, just', 'G863|ἀφίημι|to forgive, let go', 'G93|ἀδικία|unrighteousness', 'G264|ἁμαρτάνω|to sin',
      'G5583|ψεύστης|liar'
    ],
    met: ['G31|ἀγγελία|message', 'G312|ἀναγγέλλω|to announce'],
    lines: {
      '1John.1.5': [
        '5 And this is the message', '4 that we have heard from him', '3 and announce to you:', '5 God is light,',
        '7 and in him there is no darkness at all.'
      ],
      '1John.1.6': [
        '2 If we say', '5 that we have fellowship with him', '5 and walk in the darkness,', '1 we lie', '5 and do not do the truth.'
      ],
      '1John.1.7': [
        '5 If we walk in the light', '6 as he is in the light,', '4 we have fellowship with one another,',
        '7 and the blood of Jesus his Son', '5 cleanses us from all sin.'
      ],
      '1John.1.8': ['2 If we say', '4 that we have no sin,', '2 we deceive ourselves', '7 and the truth is not in us.'],
      '1John.1.9': [
        '5 If we confess our sins,', '4 he is faithful and just', '5 to forgive us our sins', '3 and cleanse us',
        '3 from all unrighteousness.'
      ],
      '1John.1.10': ['2 If we say', '3 that we have not sinned,', '3 we make him a liar', '8 and his word is not in us.']
    },
    check: [
      ['What does ἐὰν εἴπωμεν mean?', 'if we say', 'because we said', 'when he says', 'we are saying'],
      ['What does ὁ θεὸς φῶς ἐστιν mean?', 'God is light', 'the light is God', 'God is in the light'],
      ['What does ὁμολογῶμεν τὰς ἁμαρτίας ἡμῶν mean?', 'we confess our sins', 'we forgive our sins', 'we have not sinned']
    ]
  },
  {
    day: 21,
    title: 'By this we know',
    notes: [
      {
        text: 'ἐν τούτῳ γινώσκομεν, “by this we know”, is one of John’s favorite lines. ἐν usually means “in”, but it can also mean “by”.',
        examples: [['ἐν τούτῳ γινώσκομεν ὅτι', 'by this we know that']]
      },
      {
        text: 'The ending -ειν means “to do something”. εἶναι, “to be”, is an odd one, so learn it by sight.',
        examples: [['μένειν', 'to remain'], ['περιπατεῖν', 'to walk'], ['εἶναι', 'to be']]
      },
      {
        text: 'Three times John starts with what someone claims: ὁ λέγων, “the one who says”. Then he holds the claim up against how that person lives.',
        examples: [['ὁ ἀγαπῶν', 'the one who loves'], ['ὁ μισῶν', 'the one who hates']]
      },
      { text: 'This is your longest reading so far, at 212 words. Take it in two sittings if you like. The course remembers where you were.' }
    ],
    words: [
      'G5040|τεκνίον|little child', 'G3441|μόνος|only, alone', 'G3650|ὅλος|whole', 'G5048|τελειόω|to make complete',
      'G3784|ὀφείλω|to owe, ought', 'G27|ἀγαπητός|beloved', 'G2537|καινός|new', 'G3820|παλαιός|old', 'G227|ἀληθής|true',
      'G3855|παράγω|to pass away', 'G1511|εἶναι|to be', 'G2193|ἕως|until'
    ],
    met: [
      'G3875|παράκλητος|advocate, helper', 'G2434|ἱλασμός|atoning sacrifice', 'G230|ἀληθῶς|truly',
      'G4625|σκάνδαλον|something that makes a person stumble', 'G5186|τυφλόω|to blind'
    ],
    lines: {
      '1John.2.1': [
        '2 My children,', '3 I write these things to you', '3 so that you will not sin.', '4 And if anyone does sin,',
        '5 we have an advocate with the Father,', '3 Jesus Christ, the righteous one.'
      ],
      '1John.2.2': [
        '4 And he is the atoning sacrifice', '4 for our sins,', '6 and not only for ours', '6 but also for the whole world.'
      ],
      '1John.2.3': ['4 And by this we know', '3 that we have come to know him:', '5 if we keep his commandments.'],
      '1John.2.4': [
        '5 The one who says, I have come to know him,', '6 and does not keep his commandments', '2 is a liar,',
        '7 and the truth is not in him.'
      ],
      '1John.2.5': [
        '7 But whoever keeps his word,', '3 truly in him', '5 the love of God has been made complete.', '3 By this we know',
        '4 that we are in him.'
      ],
      '1John.2.6': [
        '5 The one who says that he remains in him', '1 ought,', '3 just as he walked,', '4 to walk in the same way himself.'
      ],
      '1John.2.7': [
        '1 Beloved,', '5 it is not a new commandment that I write to you', '3 but an old commandment',
        '4 that you had from the beginning.', '5 The old commandment is', '4 the word that you heard.'
      ],
      '1John.2.8': [
        '5 Again, it is a new commandment that I write to you,', '8 which is true in him and in you,',
        '4 because the darkness is passing away', '7 and the true light is already shining.'
      ],
      '1John.2.9': [
        '6 The one who says that he is in the light', '5 and hates his brother', '4 is in the darkness', '2 until now.'
      ],
      '1John.2.10': [
        '5 The one who loves his brother', '4 remains in the light,', '6 and nothing in him makes anyone stumble.'
      ],
      '1John.2.11': [
        '6 But the one who hates his brother', '4 is in the darkness', '5 and walks in the darkness',
        '5 and does not know where he is going,', '4 because the darkness has blinded', '3 his eyes.'
      ]
    },
    compare: {
      ref: '1John.2.2',
      ask: 'ἱλασμός appears only twice in the New Testament, both times in this letter, and it is hard to put into English. What does each translation choose?'
    },
    check: [
      ['What does ἐν τούτῳ γινώσκομεν mean?', 'by this we know', 'in him we remain', 'we know this one', 'this is known'],
      ['What does περιπατεῖν mean?', 'to walk', 'he walks', 'we walk', 'the one who walks'],
      ['Which commandment is ἐντολὴ καινή?', 'a new one', 'an old one', 'a true one', 'the first one']
    ]
  },
  {
    day: 22,
    title: 'Do not love the world',
    notes: [
      {
        text: 'ὁ, ἡ and τό can turn almost anything into a person or a thing. English has to add “one” or “things”.',
        examples: [
          ['τὸν ἀπ᾽ ἀρχῆς', 'the one who is from the beginning'],
          ['τὸν πονηρόν', 'the evil one'],
          ['τὰ ἐν τῷ κόσμῳ', 'the things in the world']
        ]
      },
      {
        text: 'John says γράφω three times and then ἔγραψα three times. The second set may mean this same letter, seen from the readers’ side: by the time they read it, he wrote it.',
        examples: [['γράφω', 'I write'], ['ἔγραψα', 'I wrote']]
      },
      {
        text: 'You will see this phrase all over the New Testament. Word for word it is “into the age”.',
        examples: [['εἰς τὸν αἰῶνα', 'forever']]
      }
    ],
    words: [
      'G3528|νικάω|to conquer', 'G3813|παιδίον|child', 'G2478|ἰσχυρός|strong', 'G3366|μηδέ|nor, and not',
      'G1939|ἐπιθυμία|desire', 'G979|βίος|life, possessions', 'G165|αἰών|age', 'G2078|ἔσχατος|last', 'G3568|νῦν|now',
      'G1831|ἐξέρχομαι|to go out', 'G40|ἅγιος|holy'
    ],
    met: [
      'G3495|νεανίσκος|young man', 'G212|ἀλαζονεία|pride, boasting', 'G500|ἀντίχριστος|antichrist',
      'G3606|ὅθεν|from which, so', 'G5545|χρῖσμα|anointing'
    ],
    lines: {
      '1John.2.12': ['3 I write to you, children,', '5 because your sins have been forgiven', '4 for the sake of his name.'],
      '1John.2.13': [
        '3 I write to you, fathers,', '5 because you know the one who is from the beginning.', '3 I write to you, young men,',
        '4 because you have conquered the evil one.', '3 I wrote to you, children,', '4 because you know the Father.'
      ],
      '1John.2.14': [
        '3 I wrote to you, fathers,', '5 because you know the one who is from the beginning.', '3 I wrote to you, young men,',
        '3 because you are strong,', '8 and the word of God remains in you,', '4 and you have conquered the evil one.'
      ],
      '1John.2.15': [
        '4 Do not love the world', '5 or the things in the world.', '5 If anyone loves the world,',
        '8 the love of the Father is not in him.'
      ],
      '1John.2.16': [
        '6 For everything in the world,', '4 the desire of the flesh', '5 and the desire of the eyes', '5 and the pride of life,',
        '5 is not from the Father', '5 but is from the world.'
      ],
      '1John.2.17': [
        '4 And the world is passing away', '4 and its desire too,', '7 but the one who does the will of God', '4 remains forever.'
      ],
      '1John.2.18': [
        '4 Children, it is the last hour,', '3 and just as you heard', '3 that antichrist is coming,',
        '5 even now many antichrists have come.', '2 From this we know', '4 that it is the last hour.'
      ],
      '1John.2.19': [
        '3 They went out from us,', '5 but they were not of us;', '5 for if they had been of us,', '4 they would have stayed with us.',
        '3 But this was so that it would be shown', '6 that they are not all of us.'
      ],
      '1John.2.20': ['4 And you have an anointing', '3 from the Holy One,', '3 and you all know.']
    },
    compare: {
      ref: '1John.2.20',
      ask: 'Some manuscripts have πάντες, “you all know”. Others have πάντα, “you know all things”. Which does each translation follow?'
    },
    check: [
      ['What does εἰς τὸν αἰῶνα mean?', 'forever', 'into the world', 'at the last hour', 'from the beginning'],
      ['What does τὰ ἐν τῷ κόσμῳ mean?', 'the things in the world', 'the one in the world', 'the world is in him'],
      ['What does μὴ ἀγαπᾶτε mean?', 'do not love', 'they did not love', 'we do not love', 'the one who does not love']
    ]
  },
  {
    day: 23,
    title: 'Remain in him',
    notes: [
      {
        text: 'Greek says “every … not” where English says “no”.',
        examples: [['πᾶν ψεῦδος … οὐκ ἔστιν', 'no lie is …'], ['πᾶς ἀνθρωποκτόνος οὐκ ἔχει', 'no murderer has']]
      },
      {
        text: 'After ἀρνέομαι, “to deny”, Greek adds a “not” that English leaves out. Verse 22 speaks of someone who denies that Jesus is the Christ.',
        examples: [['ὁ ἀρνούμενος ὅτι Ἰησοῦς οὐκ ἔστιν ὁ Χριστός', 'the one who denies that Jesus is the Christ']]
      },
      {
        text: 'The endings -έτω and -έσθω say “let him”, “let it” or “let her”. You met the second one on day 14.',
        examples: [['ἐν ὑμῖν μενέτω', 'let it remain in you'], ['μὴ ταρασσέσθω', 'let it not be troubled']]
      },
      {
        text: 'Here is another family.',
        examples: [['δίκαιος', 'righteous'], ['ἡ δικαιοσύνη', 'righteousness'], ['ἡ ἀδικία', 'unrighteousness']]
      }
    ],
    words: [
      'G5579|ψεῦδος|lie', 'G720|ἀρνέομαι|to deny', 'G1860|ἐπαγγελία|promise', 'G5532|χρεία|need', 'G1321|διδάσκω|to teach',
      'G3954|παρρησία|boldness, confidence', 'G3952|παρουσία|coming', 'G1343|δικαιοσύνη|righteousness'
    ],
    met: ['G1861|ἐπαγγέλλω|to promise', 'G153|αἰσχύνομαι|to be ashamed'],
    lines: {
      '1John.2.21': [
        '3 I did not write to you', '5 because you do not know the truth,', '4 but because you know it,',
        '9 and because no lie is from the truth.'
      ],
      '1John.2.22': [
        '4 Who is the liar', '4 except the one who denies', '6 that Jesus is the Christ?', '4 This is the antichrist,',
        '7 the one who denies the Father and the Son.'
      ],
      '1John.2.23': [
        '5 Everyone who denies the Son', '4 does not have the Father either;', '4 the one who confesses the Son',
        '4 has the Father too.'
      ],
      '1John.2.24': [
        '5 As for you, what you heard from the beginning,', '3 let it remain in you.', '4 If it remains in you,',
        '4 what you heard from the beginning,', '5 then you, in the Son', '5 and in the Father, will remain.'
      ],
      '1John.2.25': ['5 And this is the promise', '4 that he himself made to us:', '4 eternal life.'],
      '1John.2.26': ['3 I wrote these things to you', '4 about those who are leading you astray.'],
      '1John.2.27': [
        '4 And as for you, the anointing', '4 that you received from him', '3 remains in you,', '4 and you have no need',
        '4 for anyone to teach you.', '5 But as his anointing', '4 teaches you about all things', '3 and is true',
        '4 and is not a lie,', '4 and just as it taught you,', '3 remain in him.'
      ],
      '1John.2.28': [
        '3 And now, children,', '3 remain in him,', '3 so that when he appears', '2 we may have confidence',
        '5 and not be ashamed before him', '4 at his coming.'
      ],
      '1John.2.29': [
        '2 If you know', '3 that he is righteous,', '1 you know', '7 that everyone who does righteousness', '3 has been born of him.'
      ]
    },
    compare: {
      ref: '1John.2.27',
      ask: 'The last three words can be “remain in him”, “you remain in him” or “remain in it”. What does each translation say?'
    },
    check: [
      ['What does ὁ ἀρνούμενος τὸν υἱόν mean?', 'the one who denies the Son', 'the one who has the Son', 'he will teach the Son'],
      ['What does μενέτω mean?', 'let it remain', 'you remain', 'to remain', 'he remained'],
      ['What does ἡ ἐπαγγελία mean?', 'the promise', 'the message', 'the commandment', 'the coming']
    ]
  },
  {
    day: 24,
    title: 'Children of God, now',
    notes: [
      {
        text: 'Two verbs about the future, both with -μεθα for “we”.',
        examples: [['ἐσόμεθα', 'we will be'], ['ὀψόμεθα', 'we will see']]
      },
      {
        text: 'In this letter ἐκεῖνος, “that one”, is often John’s way of speaking about Jesus.',
        examples: [['καθὼς ἐκεῖνος ἁγνός ἐστιν', 'just as he is pure']]
      },
      {
        text: 'γεγέννηται has the doubled first sound you met on day 8. Someone has been born, and is now a child.',
        examples: [['ἐκ τοῦ θεοῦ γεγέννηται', 'has been born of God']]
      },
      { text: 'A Greek present like ἁμαρτάνει can mean “sins” or “goes on sinning”. That matters in this passage, so keep 1 John 1:8 in mind as you read.' }
    ],
    words: [
      'G3768|οὔπω|not yet', 'G3664|ὅμοιος|like', 'G1680|ἐλπίς|hope', 'G1909|ἐπί|on, upon', 'G458|ἀνομία|lawlessness',
      'G142|αἴρω|to take up, take away', 'G3367|μηδείς|no one', 'G1228|διάβολος|devil', 'G3089|λύω|to loosen, destroy',
      'G4690|σπέρμα|seed', 'G5318|φανερός|plain, clear'
    ],
    met: ['G4217|ποταπός|what kind of', 'G48|ἁγνίζω|to purify', 'G53|ἁγνός|pure'],
    lines: {
      '1John.3.1': [
        '3 See what great love', '4 the Father has given us,', '4 that we should be called children of God;', '2 and we are!',
        '2 This is why', '5 the world does not know us:', '4 because it did not know him.'
      ],
      '1John.3.2': [
        '5 Beloved, now we are children of God,', '3 and it has not yet been revealed', '2 what we will be.',
        '4 We know that when he appears', '3 we will be like him,', '3 because we will see him', '2 as he is.'
      ],
      '1John.3.3': ['7 And everyone who has this hope', '2 in him', '2 purifies himself,', '4 just as he is pure.'],
      '1John.3.4': ['5 Everyone who does sin', '4 also does lawlessness,', '6 and sin is lawlessness.'],
      '1John.3.5': ['2 And you know', '3 that he appeared', '4 to take away sins,', '6 and in him there is no sin.'],
      '1John.3.6': [
        '5 Everyone who remains in him', '2 does not sin;', '3 everyone who sins', '3 has not seen him', '3 or come to know him.'
      ],
      '1John.3.7': [
        '4 Children, let no one lead you astray.', '4 The one who does righteousness', '2 is righteous,',
        '4 just as he is righteous.'
      ],
      '1John.3.8': [
        '4 The one who does sin', '4 is of the devil,', '6 because the devil has been sinning from the beginning.',
        '7 The Son of God appeared for this:', '6 to destroy the works of the devil.'
      ],
      '1John.3.9': [
        '6 Everyone who has been born of God', '3 does not do sin,', '6 because his seed remains in him;', '4 and he cannot sin,',
        '5 because he has been born of God.'
      ],
      '1John.3.10': [
        '4 By this it is plain who they are,', '4 the children of God', '5 and the children of the devil:',
        '5 everyone who does not do righteousness', '5 is not of God,', '7 nor is the one who does not love his brother.'
      ]
    },
    compare: {
      ref: '1John.3.9',
      ask: 'Which translations say “does not sin”, and which add an idea like “keeps on” or “makes a practice of”?'
    },
    check: [
      ['What does ἐσόμεθα mean?', 'we will be', 'we are', 'we were', 'we will see'],
      ['What does οὔπω mean?', 'not yet', 'never', 'already', 'no longer'],
      ['What does τὰ τέκνα τοῦ θεοῦ mean?', 'the children of God', 'the works of God', 'the Son of God', 'born of God']
    ]
  },
  {
    day: 25,
    title: 'Love in deed and truth',
    notes: [
      {
        text: 'With μή in front, a verb in -ωμεν means “let us not”. Without it, it can mean “let us”.',
        examples: [['μὴ ἀγαπῶμεν λόγῳ', 'let us not love with word']]
      },
      {
        text: 'χάριν τίνος is “for the sake of what?”. In English we just ask “why?”.',
        examples: [['χάριν τίνος ἔσφαξεν αὐτόν;', 'why did he murder him?']]
      },
      { text: 'σπλάγχνα are a person’s insides, the place where Greek speakers felt pity. We would say “heart”.' },
      {
        text: 'You read μείζων with an “of” form on day 18. Here it is again.',
        examples: [['μείζων … τῆς καρδίας ἡμῶν', 'greater than our heart']]
      }
    ],
    words: [
      'G2296|θαυμάζω|to wonder, be surprised', 'G3327|μεταβαίνω|to cross over', 'G2288|θάνατος|death', 'G2334|θεωρέω|to see, look at',
      'G2808|κλείω|to shut', 'G4698|σπλάγχνον|heart, compassion', 'G1100|γλῶσσα|tongue', 'G3982|πείθω|to persuade, reassure'
    ],
    met: [
      'G2535|Κάϊν|Cain', 'G4969|σφάζω|to slaughter, murder', 'G5484|χάριν|for the sake of',
      'G443|ἀνθρωποκτόνος|murderer', 'G2607|καταγινώσκω|to condemn'
    ],
    lines: {
      '1John.3.11': [
        '5 For this is the message', '4 that you heard from the beginning:', '3 that we should love one another,'
      ],
      '1John.3.12': [
        '3 not like Cain,', '4 who was of the evil one', '5 and murdered his brother.', '5 And why did he murder him?',
        '6 Because his works were evil,', '6 but his brother’s were righteous.'
      ],
      '1John.3.13': ['4 And do not be surprised, brothers,', '5 if the world hates you.'],
      '1John.3.14': [
        '2 We know', '8 that we have crossed over from death to life,', '4 because we love the brothers.',
        '3 The one who does not love', '4 remains in death.'
      ],
      '1John.3.15': [
        '6 Everyone who hates his brother', '2 is a murderer,', '2 and you know', '7 that no murderer has eternal life',
        '3 remaining in him.'
      ],
      '1John.3.16': [
        '5 By this we have come to know love:', '4 that he, for us,', '4 laid down his life.', '3 And we ought',
        '3 for the brothers', '3 to lay down our lives.'
      ],
      '1John.3.17': [
        '8 But whoever has the world’s goods', '7 and sees his brother in need', '7 and shuts his heart against him,',
        '5 how does the love of God', '3 remain in him?'
      ],
      '1John.3.18': ['3 Children, let us not love', '4 with word or with tongue', '5 but in deed and truth.'],
      '1John.3.19': [
        '4 And by this we will know', '5 that we are of the truth', '3 and before him', '4 will reassure our heart,'
      ],
      '1John.3.20': [
        '6 if our heart condemns us,', '5 because God is greater', '3 than our heart', '3 and knows all things.'
      ]
    },
    compare: {
      ref: '1John.3.20',
      ask: 'The Greek of this verse is hard, and translators divide it in different ways. How does each one join it to verse 19?'
    },
    check: [
      ['What does ὁ μὴ ἀγαπῶν mean?', 'the one who does not love', 'do not love', 'he did not love', 'let us not love'],
      ['What does ἐκ τοῦ θανάτου εἰς τὴν ζωήν mean?', 'from death to life', 'from life to death', 'death and life'],
      ['What does ὀφείλομεν mean?', 'we ought', 'we know', 'we lay down', 'we have']
    ]
  },
  {
    day: 26,
    title: 'Test the spirits',
    notes: [
      {
        text: 'Words that end in -μα all go with τό, and they all change in the same way. You know several: ὄνομα, αἷμα, θέλημα, ῥῆμα, σπέρμα.',
        table: [
          ['Greek', 'Meaning'],
          ['τὸ πνεῦμα', 'the spirit'],
          ['τοῦ πνεύματος', 'of the spirit'],
          ['τῷ πνεύματι', 'to, in or by the spirit'],
          ['τὰ πνεύματα', 'the spirits']
        ]
      },
      {
        text: 'ἀκούω with an “of” form means to listen to a person.',
        examples: [['ἀκούει ἡμῶν', 'listens to us']]
      },
      {
        text: 'εἰ can also mean “whether”.',
        examples: [['εἰ ἐκ τοῦ θεοῦ ἐστιν', 'whether they are from God']]
      },
      { text: 'There are only a few new words today. Look back at any lines you missed yesterday, then enjoy how much of this you can already read.' }
    ],
    words: ['G1799|ἐνώπιον|before, in the sight of', 'G4151|πνεῦμα|spirit, breath', 'G1381|δοκιμάζω|to test'],
    met: ['G701|ἀρεστός|pleasing', 'G5578|ψευδοπροφήτης|false prophet', 'G4106|πλάνη|error, deceit'],
    lines: {
      '1John.3.21': ['1 Beloved,', '6 if our heart does not condemn us,', '5 we have confidence before God,'],
      '1John.3.22': [
        '4 and whatever we ask', '3 we receive from him,', '5 because we keep his commandments',
        '6 and do what is pleasing in his sight.'
      ],
      '1John.3.23': [
        '6 And this is his commandment:', '4 that we believe in the name', '5 of his Son Jesus Christ', '3 and love one another,',
        '4 just as he gave us the commandment.'
      ],
      '1John.3.24': [
        '6 And the one who keeps his commandments', '3 remains in him,', '4 and he in him.', '4 And by this we know',
        '4 that he remains in us:', '3 by the Spirit', '3 whom he gave us.'
      ],
      '1John.4.1': [
        '5 Beloved, do not believe every spirit,', '4 but test the spirits,', '5 whether they are from God,',
        '3 because many false prophets', '4 have gone out into the world.'
      ],
      '1John.4.2': [
        '3 By this you know', '4 the Spirit of God:', '4 every spirit that confesses', '2 Jesus Christ', '3 come in the flesh',
        '4 is from God,'
      ],
      '1John.4.3': [
        '8 and every spirit that does not confess Jesus', '5 is not from God.', '6 And this is the spirit of the antichrist,',
        '2 which you have heard', '2 is coming,', '7 and now it is already in the world.'
      ],
      '1John.4.4': [
        '6 You are from God, children,', '3 and you have conquered them,', '3 because greater is', '3 the one in you',
        '5 than the one in the world.'
      ],
      '1John.4.5': [
        '5 They are from the world;', '2 because of this', '4 they speak from the world,', '5 and the world listens to them.'
      ],
      '1John.4.6': [
        '5 We are from God.', '6 The one who knows God listens to us;', '6 the one who is not from God', '3 does not listen to us.',
        '3 From this we know', '4 the spirit of truth', '5 and the spirit of error.'
      ]
    },
    compare: {
      ref: '1John.4.6',
      ask: 'The oldest manuscripts do not use capital letters to mark names. So is it “the Spirit of truth” or “the spirit of truth”? See what each translation decided.'
    },
    check: [
      ['What does πᾶν πνεῦμα mean?', 'every spirit', 'the Spirit of God', 'the spirits', 'of the spirit'],
      ['What does ἀκούει ἡμῶν mean?', 'he listens to us', 'we listen to him', 'he heard you', 'our heart'],
      ['What does ὁ ἐν ὑμῖν mean?', 'the one in you', 'he is in us', 'you are in him', 'the things in you']
    ]
  },
  {
    day: 27,
    title: 'God is love',
    notes: [
      {
        text: 'These ten verses use the word “love” in some form 18 times. You can read every one of them now.',
        table: [
          ['Greek', 'Meaning'],
          ['ἡ ἀγάπη', 'love'],
          ['ἀγαπητοί', 'beloved, dear friends'],
          ['ὁ ἀγαπῶν', 'the one who loves'],
          ['ἠγάπησεν', 'he loved'],
          ['ἠγαπήκαμεν', 'we have loved'],
          ['ἀγαπᾶν', 'to love']
        ]
      },
      {
        text: 'ἀγαπῶμεν can be “we love”, “let us love”, or, after ἐάν, “if we love”. Look at the words around it.',
        examples: [['ἀγαπῶμεν ἀλλήλους', 'let us love one another'], ['ἐὰν ἀγαπῶμεν ἀλλήλους', 'if we love one another']]
      },
      {
        text: 'Day 1 pays off here. ὁ marks θεός as the one being talked about, so this says “God is love”, not “love is God”.',
        examples: [['ὁ θεὸς ἀγάπη ἐστίν', 'God is love']]
      },
      { text: 'Verse 12 begins almost exactly like John 1:18, which you read on day 8. See whether you can spot what changed.' }
    ],
    words: ['G2198|ζάω|to live', 'G4990|σωτήρ|savior'],
    lines: {
      '1John.4.7': [
        '3 Beloved, let us love one another,', '7 because love is from God,', '4 and everyone who loves', '4 has been born of God',
        '4 and knows God.'
      ],
      '1John.4.8': ['3 The one who does not love', '4 has not come to know God,', '5 because God is love.'],
      '1John.4.9': [
        '3 By this was revealed', '6 the love of God among us:', '6 that his one and only Son', '6 God has sent into the world',
        '4 so that we might live through him.'
      ],
      '1John.4.10': [
        '5 In this is love:', '6 not that we have loved God', '5 but that he loved us', '5 and sent his Son',
        '5 as the atoning sacrifice for our sins.'
      ],
      '1John.4.11': ['7 Beloved, if God loved us in this way,', '3 we too ought', '2 to love one another.'],
      '1John.4.12': [
        '4 No one has ever seen God.', '3 If we love one another,', '5 God remains in us,', '6 and his love in us',
        '2 has been made complete.'
      ],
      '1John.4.13': [
        '3 By this we know', '4 that we remain in him', '4 and he in us:', '5 that of his Spirit', '2 he has given us.'
      ],
      '1John.4.14': [
        '5 And we have seen and testify', '6 that the Father has sent the Son', '3 as Savior of the world.'
      ],
      '1John.4.15': [
        '3 Whoever confesses', '7 that Jesus is the Son of God,', '5 God remains in him,', '5 and he in God.'
      ],
      '1John.4.16': [
        '5 And we have come to know and have believed', '8 the love that God has for us.', '4 God is love,',
        '6 and the one who remains in love', '4 remains in God,', '6 and God remains in him.'
      ]
    },
    check: [
      ['What does ὁ θεὸς ἀγάπη ἐστίν mean?', 'God is love', 'love is God', 'God loved', 'the love of God'],
      ['What does ἵνα ζήσωμεν δι᾽ αὐτοῦ mean?', 'so that we might live through him', 'because we live with him', 'if we live in him'],
      ['What does αὐτὸς ἠγάπησεν ἡμᾶς mean?', 'he loved us', 'we loved him', 'he loved you', 'they loved us']
    ]
  },
  {
    day: 28,
    title: 'Perfect love, and faith that conquers',
    notes: [
      {
        text: 'More families. This time you know the verb first, and the noun is new.',
        examples: [
          ['πιστεύω, ἡ πίστις', 'I believe, faith'],
          ['νικάω, ἡ νίκη', 'I conquer, victory'],
          ['ὁ φόβος, ὁ φοβούμενος', 'fear, the one who fears']
        ]
      },
      {
        text: '“The love of God” can be God’s love for us or our love for God, and Greek has the same two meanings. In 5:3 it is our love for him.',
        examples: [['ἡ ἀγάπη τοῦ θεοῦ', 'the love of God']]
      },
      {
        text: 'ὅταν means “when” or “whenever”. The ἄν you already know is hiding at the end of it.',
        examples: [['ὅταν τὸν θεὸν ἀγαπῶμεν', 'when we love God']]
      }
    ],
    words: [
      'G5401|φόβος|fear', 'G5046|τέλειος|complete, perfect', 'G1854|ἔξω|out, outside', 'G906|βάλλω|to throw', 'G5399|φοβέω|to fear',
      'G3752|ὅταν|when, whenever', 'G4102|πίστις|faith'
    ],
    met: ['G2851|κόλασις|punishment', 'G926|βαρύς|heavy', 'G3529|νίκη|victory'],
    lines: {
      '1John.4.17': [
        '7 By this love has been made complete with us,', '3 so that we may have confidence', '5 in the day of judgment,',
        '4 because just as he is', '3 so are we', '4 in this world.'
      ],
      '1John.4.18': [
        '6 There is no fear in love;', '4 but perfect love', '4 throws fear out,', '5 because fear has to do with punishment.',
        '3 And the one who fears', '5 has not been made complete in love.'
      ],
      '1John.4.19': ['2 We love', '5 because he first loved us.'],
      '1John.4.20': [
        '3 If anyone says,', '4 I love God,', '5 and hates his brother,', '2 he is a liar;',
        '7 for the one who does not love his brother', '2 whom he has seen', '8 cannot love God, whom he has not seen.'
      ],
      '1John.4.21': [
        '7 And we have this commandment from him:', '5 that the one who loves God', '5 should love his brother too.'
      ],
      '1John.5.1': [
        '3 Everyone who believes', '5 that Jesus is the Christ', '4 has been born of God,', '6 and everyone who loves the parent',
        '6 loves the one born of him too.'
      ],
      '1John.5.2': [
        '3 By this we know', '6 that we love the children of God:', '4 when we love God', '5 and do his commandments.'
      ],
      '1John.5.3': [
        '7 For this is the love of God:', '5 that we keep his commandments.', '4 And his commandments', '3 are not heavy,'
      ],
      '1John.5.4': [
        '7 because everything born of God', '3 conquers the world.', '5 And this is the victory', '4 that conquered the world:',
        '3 our faith.'
      ],
      '1John.5.5': [
        '7 And who is the one who conquers the world', '4 except the one who believes', '7 that Jesus is the Son of God?'
      ]
    },
    compare: {
      ref: '1John.4.19',
      ask: 'Some manuscripts add αὐτόν: “we love him”. Which of the translations do?'
    },
    check: [
      ['What does ἡ πίστις ἡμῶν mean?', 'our faith', 'your faith', 'we believe', 'our victory'],
      ['What does φόβος οὐκ ἔστιν ἐν τῇ ἀγάπῃ mean?', 'there is no fear in love', 'love is not afraid of God', 'fear is in the world'],
      ['What does ὁ νικῶν τὸν κόσμον mean?', 'the one who conquers the world', 'the world conquers', 'he loved the world']
    ]
  },
  {
    day: 29,
    title: 'The testimony',
    notes: [
      {
        text: 'μαρτυρία and its family run all through this passage. The English word “martyr” comes from the same root: a martyr was first of all a witness.',
        examples: [
          ['ἡ μαρτυρία', 'the testimony'],
          ['οἱ μαρτυροῦντες', 'those who testify'],
          ['μεμαρτύρηκεν', 'he has testified']
        ]
      },
      {
        text: 'ὕδωρ, “water”, changes much as φῶς does. The τ appears as soon as something is added.',
        table: [
          ['Alone', '“Of” form', 'After ἐν'],
          ['τὸ ὕδωρ', 'τοῦ ὕδατος', 'ἐν τῷ ὕδατι'],
          ['τὸ φῶς', 'τοῦ φωτός', 'ἐν τῷ φωτί']
        ]
      },
      {
        text: 'πιστεύω can stand with εἰς or with a “to” form. With εἰς it is “believe in”. With the “to” form it is often simply “believe” what someone says.',
        examples: [['ὁ πιστεύων εἰς τὸν υἱόν', 'the one who believes in the Son'], ['ὁ μὴ πιστεύων τῷ θεῷ', 'the one who does not believe God']]
      }
    ],
    words: ['G5204|ὕδωρ|water', 'G5140|τρεῖς|three'],
    lines: {
      '1John.5.6': [
        '4 This is the one who came', '4 through water and blood,', '2 Jesus Christ:', '5 not with the water only',
        '8 but with the water and with the blood.', '4 And the Spirit is', '2 the one who testifies,',
        '6 because the Spirit is the truth.'
      ],
      '1John.5.7': ['5 For there are three that testify:'],
      '1John.5.8': ['8 the Spirit and the water and the blood,', '3 and the three', '4 agree as one.'],
      '1John.5.9': [
        '6 If we receive the testimony of people,', '6 the testimony of God is greater,', '7 because this is the testimony of God:',
        '2 that he has testified', '4 about his Son.'
      ],
      '1John.5.10': [
        '7 The one who believes in the Son of God', '5 has the testimony in himself.', '5 The one who does not believe God',
        '3 has made him a liar,', '6 because he has not believed in the testimony', '4 that God has given', '4 about his Son.'
      ],
      '1John.5.11': ['5 And this is the testimony:', '7 God gave us eternal life,', '4 and this life', '5 is in his Son.'],
      '1John.5.12': [
        '4 The one who has the Son', '3 has life;', '7 the one who does not have the Son of God', '4 does not have life.'
      ],
      '1John.5.13': [
        '3 I wrote these things to you', '2 so that you may know', '4 that you have eternal life,', '2 you who believe',
        '7 in the name of the Son of God.'
      ]
    },
    compare: {
      ref: '1John.5.7',
      ask: 'The King James Version has a longer sentence here about “the Father, the Word, and the Holy Ghost”. It is missing from almost all Greek manuscripts. Which other translations have it?'
    },
    check: [
      ['What does ἔχει τὴν ζωήν mean?', 'has life', 'gave life', 'is life', 'will live'],
      ['What does δι᾽ ὕδατος καὶ αἵματος mean?', 'through water and blood', 'because of the Spirit', 'the water and the blood'],
      ['What does ἵνα εἰδῆτε mean?', 'so that you may know', 'if you see', 'because we know', 'you knew']
    ]
  },
  {
    day: 30,
    title: 'We know',
    notes: [
      {
        text: 'The letter ends with three things John is sure of. Each begins the same way.',
        examples: [['οἴδαμεν ὅτι', 'we know that']]
      },
      {
        text: 'πρὸς θάνατον is “toward death”: sin that leads to death. Christians have long discussed which sin John had in mind. The Greek does not say.',
        examples: [['ἁμαρτία πρὸς θάνατον', 'sin that leads to death']]
      },
      {
        text: 'The last command is addressed to “children”, a τό word, so “yourselves” takes a τό ending as well.',
        examples: [['φυλάξατε ἑαυτά', 'keep yourselves']]
      },
      { text: 'When you finish today, you will have read a whole New Testament book in Greek. Good places to go next: read 1 John again from the start, then the rest of John’s Gospel, which uses mostly the same words. Keep your words fresh in Vocabulary, and open Grammar when you want the proper names for the patterns you already know.' }
    ],
    words: [
      'G2596|κατά|according to', 'G2065|ἐρωτάω|to ask', 'G681|ἅπτω|to touch', 'G2749|κεῖμαι|to lie, be placed',
      'G2240|ἥκω|to have come', 'G5442|φυλάσσω|to guard, keep', 'G1497|εἴδωλον|idol'
    ],
    met: ['G155|αἴτημα|request', 'G1271|διάνοια|understanding, mind'],
    lines: {
      '1John.5.14': [
        '5 And this is the confidence', '4 that we have before him:', '4 that if we ask anything', '4 according to his will,',
        '2 he hears us.'
      ],
      '1John.5.15': [
        '3 And if we know', '3 that he hears us', '3 in whatever we ask,', '3 we know that we have', '2 the requests',
        '4 that we have asked of him.'
      ],
      '1John.5.16': [
        '6 If anyone sees his brother', '2 sinning a sin', '3 that does not lead to death,', '1 he will ask,',
        '4 and he will give him life,', '5 for those whose sin does not lead to death.', '4 There is a sin that leads to death;',
        '4 I am not saying about that one', '2 that he should ask.'
      ],
      '1John.5.17': ['4 All unrighteousness is sin,', '3 and there is sin', '3 that does not lead to death.'],
      '1John.5.18': [
        '8 We know that everyone who has been born of God', '2 does not sin,', '6 but the one who was born of God',
        '2 keeps himself,', '6 and the evil one does not touch him.'
      ],
      '1John.5.19': ['6 We know that we are of God,', '4 and the whole world', '4 lies under the evil one.'],
      '1John.5.20': [
        '8 And we know that the Son of God has come', '4 and has given us understanding', '4 so that we may know the true one,',
        '5 and we are in the true one,', '6 in his Son Jesus Christ.', '5 This is the true God', '3 and eternal life.'
      ],
      '1John.5.21': ['3 Children, keep yourselves', '3 from idols.']
    },
    compare: {
      ref: '1John.5.18',
      ask: 'Some manuscripts say that the one born of God “keeps himself”, others that he “keeps him”. How does each translation read it?'
    },
    check: [
      ['What does οἴδαμεν ὅτι ἐκ τοῦ θεοῦ ἐσμεν mean?', 'we know that we are of God', 'you know that he is God', 'we know that God is true'],
      ['What does κατὰ τὸ θέλημα αὐτοῦ mean?', 'according to his will', 'because of his name', 'before him', 'against the world'],
      ['What does φυλάξατε ἑαυτὰ ἀπὸ τῶν εἰδώλων mean?', 'keep yourselves from idols', 'the idols are not true', 'take the idols away']
    ]
  }
]
