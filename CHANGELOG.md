# Changelog

All notable changes to Open Bible Study are recorded here. This file is written **for humans** —
each entry says, in plain language, what changed and why it matters to someone using the app.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) (`MAJOR.MINOR.PATCH`). Releases are
tagged and named `vMAJOR.MINOR.PATCH` (e.g. `v0.1.2`). See [docs/RELEASING.md](docs/RELEASING.md)
for how a release is cut — **every release must add a dated section here before the version is
bumped.**

Group changes under: **Added** (new features), **Changed** (changes to existing behavior),
**Fixed** (bug fixes), **Removed** (removed features), **Deprecated**, **Security**.

## [Unreleased]

_Nothing yet._

## [0.7.1] - 2026-12-27

### Added

- **Connect the assistant to your own AI server**, on desktop. Enter the address of a server on your computer or network, such as Ollama, LM Studio or llama.cpp, or of an online service with an OpenAI-compatible API, and add a key if it needs one. The app finds the models it offers. Your operating system encrypts the key, and study backups leave it out. On a Mac, choose Allow when macOS asks to let the app find devices on your network. The app waits for your answer, then connects by itself.
- Documents you add to the assistant are now searched by their words as well as by meaning, so they work with any server.
- **Update the desktop app from inside it.** When there is a new version, choose Download and keep reading. The app checks the file and gets it ready, then a Restart button closes the app and reopens it as the new version. It works on a Mac, on Windows, and with the Linux AppImage. The Linux .deb package still saves the installer for you to open. This starts with the update after this one, so install this version by hand once more.

### Changed

- **One Settings window on desktop, behind one gear.** The separate info window is gone. Settings now has a page each for display, original texts, your translations, the AI assistant, study backups, updates and licenses. The app’s version is at the bottom left.
- **Light, Dark and E-ink** are now chosen in Settings, under Display. The sun and moon button is gone from the toolbar.
- The Reading display menu above the text is shorter. Chapter and verse numbers, and choices for a single translation, are now in Settings under Display. Your earlier choices are kept.
- **The assistant finds verses by topic, and follows your conversation.** Ask what the Bible says about worry and it looks up Matthew 6 and Philippians 4, even though the King James never uses that word. Ask “why did he weep?” next and it returns to the passage you were discussing. For questions that name no passage, it first asks your AI server where to look, then reads those verses in your translation. Answers to these questions start a little later.
- Bold and italic text, headings and lists in the assistant’s replies now look like that instead of showing asterisks. Verses listed under a reply are grouped by passage.
- **The app no longer includes or downloads an AI model.** If you used the built-in assistant, connect a server to keep using it. If yours ran on Ollama, it stays connected. If you built the search-by-meaning index, rebuild it once for the new server.
- The assistant contacts its server only when you open it, open its settings or ask something, not when the app starts.
- The credits now say that the two Greek New Testaments used to check word order are in the public domain.

### Fixed

- On a Mac, permission to reach a server on your home network could be saved for a different app, so this one stayed blocked. The app now has its own identity for macOS.
- In the interlinear on desktop, the whole window could scroll down into empty space.

### Removed

- The built-in AI engine. This makes the desktop downloads smaller, most of all on Windows and Linux, and removes six packages with known security warnings. The assistant’s settings offer to delete the models earlier versions downloaded, which can take up several gigabytes.

## [0.7.0] - 2026-12-27

### Added

- **A 30-day Greek course** in Learn, on desktop and Android. It starts with the letters and John 1:1, and by the end you have read John 1:1–18, passages from John 1, 3, 14 and 15, and all of 1 John in Greek. Each day has a warm-up, short notes in plain English, new words, a reading and a check. You work out each line first and then uncover the English. Words and lines you miss come back in later warm-ups, and the 249 course words join your Vocabulary reviews. A “day” is one lesson, so go at your own speed. The earlier Greek and Hebrew lessons are still there under Grammar.
- **Import SWORD Bibles**, on desktop and Android. Choose the module’s .zip file where you already import MySword and e-Sword modules. You get the verses without footnotes, editors’ headings or closing notes. Psalm titles stay, at the start of verse 1. Which translations you import is up to you. Modules locked by their publisher, and modules that follow a verse numbering other than the King James or New Revised Standard one, do not open yet, and the app tells you so.
- **Copy verse** on desktop. Click a verse number and choose Copy verse to copy its text with the reference and translation.
- **Previous and next chapter buttons** above the text and in the interlinear on desktop. Each names the chapter it opens, and they follow canonical or chronological order.
- **Text size** on desktop, in Reading display and in Settings. It applies to every translation and to the interlinear.
- Search now understands references. Type **John 3:16** or **Psalm 23** and press Enter, or choose Go to.

### Changed

- The import screens now explain which Bible modules you can import. Modules installed through e-Sword or MySword are often locked to that program and will not open here, and the ESV, NASB and NKJV are not included because they are copyrighted. Android now shows this too.
- Closing a verse’s menu now saves the note you were writing, however you close it. Discard draft still throws the words away, and clearing a saved note never deletes it.
- Removing an imported translation keeps your highlights in it, and they return if you import the same translation again, on desktop and Android. Desktop now asks before removing one, as Android already did.

### Fixed

- Going to a verse now reliably lands on that verse. The page used to stop partway when nearby chapters were still loading.
- The reader keeps your place when you turn the interlinear on or off, visit another workspace such as Family, or change how the text is displayed.
- A translation opened beside another starts at the verse you are reading, and both stay together.
- Unsaved note drafts survive quitting the app.
- Searching for a word such as **God’s** finds that word, instead of every phrase beginning “God s…”.
- Imported MySword and e-Sword Bibles no longer show footnotes, section titles or formatting codes inside verses. Remove and import a translation again to clean up one you already have.
- On Android, a verse from an imported translation is shown, copied and shared with the translation’s abbreviation instead of an internal code.
- The toolbar’s theme button returns to E-ink if that is your daytime theme.
- God, Jesus, the Holy Spirit, Timna, Elymas and several places now show their earliest verse first.
- Vocabulary cards and drills in Learn now teach each word’s main meaning. Many showed an obscure one, such as “account” for λόγος (word) or “angels” for אֱלֹהִים (God). Your review progress is kept.
- Three Greek lessons in Learn are corrected: what a missing “the” means, the note on John 1:10, and the ending of ἀγαπᾷ.

## [0.6.5] - 2026-12-04

### Changed

- Android on/off preferences now use larger switches for reading display, Strong’s numbers, word restoration, atlas options, passage order, and update checks. Grouped selections and three-way translation overrides keep their distinct controls.
- Strong’s numbers are clearly labeled as a single global preference across translations. The translation-specific selector is labeled for layout settings.
- Speaker guides is now **Speaker & quotation notes**, with an explanation of the ❝ markers, their sources, and selective coverage.

### Fixed

- Word restoration now recognizes verified BSB words inside quotations, including the divine name in Hosea 4:15, “God” in Genesis 4:25, and ‘Lord’ in Matthew 22:43. Copying keeps the wording and punctuation printed by the edition.
- Reading through short chapters now brings the following text into view. You can scroll from Psalm 116 through Psalm 117 into Psalm 118 and back while the chapter reference follows.
- Cross-references retain the cited end of a passage. Long lists now let you show every reference. Source comparison also identifies verses that the selected edition omits.
- On Android, Back restores the selected passage range and dismisses open speaker notes. A failed annotation load offers a retry and protects existing notes and highlights.
- Android keeps reader controls inside the space available beside the system navigation bar in landscape. Rebuilding the APK after a scripture database change also reclaims the space occupied by the previous database.
- On desktop, Interlinear opens the reader from other workspaces. Assistant, Notebook, and History & bookmarks support keyboard dismissal and return focus to their opening controls.

## [0.6.4] - 2026-11-17

### Changed

- **Clearer Android navigation.** Tools focuses on the passage you are reading. Library contains the Atlas, People, Timeline, Languages, Notebook, and all saved notes and highlights, with duplicate shortcuts removed.
- **Settings and files.** Backups, export, source credits, and app updates are under the settings gear. Bookmarks and translation selection keep their toolbar shortcuts.
- **Focused study panels.** Reading display opens only reading controls. Chapter notes stay scoped to the selected chapter; the Library's notes view shows your saved annotations across the Bible. Back returns to the panel you came from.

## [0.6.3] - 2026-11-17

### Changed

- **Android reader toolbar.** Translation selection, interlinear reading, passage tools, bookmarks, and settings share one toolbar. The passage selector sits between Previous and Next and always shows the chapter. A back arrow returns to the study view that opened the passage.
- **Translation picker.** Installed editions appear as tappable bubbles beneath the toolbar button. Tap the button again to close it, or choose an edition. The current choice is marked, and imported-translation management is at the bottom.
- **Passage tools.** Study and Reading controls are grouped separately. Choose the verse inline, see its translation and published wording, and open notes, highlighting, copying, sharing, context, or source-text comparison directly.
- **Parallel reading.** Choose the edition before adding a comparison column. Reading display is available from the parallel picker for literary layout, headings, and numbering, including saved choices for individual editions. Android no longer has a separate Compare layout action.

### Fixed

- Tapping a chapter in Android’s passage picker opens its first recorded verse. Range selection still lets you choose the starting and ending verses.
- Hiding verse numbers on Android leaves the passage clear of dotted verse-action markers. Verse actions remain available from Tools and keyboard navigation.
- Returning from a related passage restores the verse and translation being studied in Passage tools. A selected bundled translation keeps its cross-references and textual variants available when an imported edition is open beside it.
- Phone controls fit narrow screens and larger system text. Switching between Study and Reading keeps the tool panel and its category buttons in place.

## [0.6.2] - 2026-11-16

### Added

- On desktop and Android, click or tap the current passage title to choose a verse, read a whole chapter, or enter a reference such as **1 Jn 4:7–12**. The picker lists the books, chapters, and verses recorded in your edition, including imported translations.
- Choose **Select range** to mark a passage while keeping the surrounding verses in view. **End in another chapter** lets you extend the selection. Parallel translations mark corresponding verses where the editions can be matched. **Clear range** removes the temporary marks.

## [0.6.1] - 2026-11-16

### Added

- **E-ink display theme.** Open the settings gear and choose **Display theme → E-ink (high contrast)** for heavier black text on white at your usual reading size. Restored words have a solid underline, and selected words appear white on black.

### Fixed

- Android’s status and navigation bars now follow the selected theme so the clock and navigation controls stay legible when you switch themes.

## [0.6.0] - 2026-11-16

### Added

- Each of the nine bundled English editions has a public data repository. You can inspect a book’s text, formatting, word links, sources, and coverage at the exact revision used by the app.
- Word study can use an edition’s own published Strong’s tags and independently corroborated original-language occurrences. In the World English Bible, John 11:35 links “wept” to its Greek form. The word tip and copying preserve WEB’s printed wording. The same verse has independently supported links in ASV and KJV.
- KJV gains 62,112 checked Greek occurrence links from CrossWire’s word alignment, including the two different forms of “sin” in 1 John 2:1. WEB and ASV gain more than 100,000 dictionary lookups between them.

### Changed

- Word evidence is resolved for each occurrence. An edition can have a verified link in one verse and an inferred dictionary lookup in the next. The evidence panel identifies the source, and translation comparisons use links to a specific original occurrence.
- Desktop and Android installers now share one checksum-verified offline library. Existing edition IDs and verse addresses carry notes, bookmarks, highlights, and reading positions into the update.

### Fixed

- The WEB and ASV distributor files tag both “God” and “earth” in Genesis 1:1 with the entry for “heavens.” The app excludes those tags and records the conflicts in each edition’s data.

## [0.5.0] - 2026-11-14

### Added

- **Android app.** Read and study offline with the same scripture library as the desktop app. Parallel translations, interlinear reading, word studies, the atlas, genealogies, and personal notes are available on the phone. The AI assistant remains a desktop feature. Install the signed APK from this release. For future updates, open **Settings → App updates** to download the installer and confirm it in Android.
- **Continuous reading.** Scroll from one chapter into the next in the reader or interlinear. Bookmarks and reading history bring you back to the passage and edition you were studying.
- **Family relationships.** A person’s profile lists siblings and groups children by their recorded parentage. Where Scripture identifies the mother, you can see which children belong to her and open the supporting passage.
- **Husband, wife, and marriage** have their own word-restoration choices and shortcuts in the word-frequency view. Quoted searches let you look for an exact word or phrase.

### Changed

- **Restored-word tips.** Hover over a restored word on desktop or tap it on Android to see exactly what that translation printed there. In BSB Genesis 4:16, the tip on *YHWH* shows “the LORD” while “of” stays in the verse. When the source is linked to a whole phrase, the tip identifies it as a phrase. Choose **Compare translations** to see other editions.
- **Interlinear translation lines** use verified word links. When an edition has only partial coverage for a verse, you can read its complete wording alongside the source. Greek word studies also flag places where the recorded word order is uncertain.

### Fixed

- Notes keep unsaved edits when you leave and return. If another editor changed the same note, you can review the saved text and your draft before choosing which to keep.
- Parallel reading and interlinear navigation preserve the verse when editions number it differently. Desktop keyboard navigation and Android’s Back action return you to the passage or study panel you came from.

## [0.4.2] - 2026-11-11

### Added

- **Settings → Preferred text order.** Choose which editions appear first in study comparisons and the automatic interlinear. Greek searches and word-frequency maps can also follow this preference. You can choose which Masoretic form appears first when a written and a read form are both recorded. Each translation’s restored words still follow its own verified source links.
- **Compare source texts** in the reader’s Lexicon shows each available edition’s reading for the selected verse. **Variants** now includes Byzantine readings and differences between inflected forms of the same Greek word.

### Fixed

- An available update stays visible when you reopen the reader during the daily check interval. **About → Check now** also offers the installer when a newer version is available and reports when it cannot reach GitHub.
- **Map a person** lists the 46 people with a documented location. Each entry counts distinct places and links to its supporting passages. The atlas distinguishes people who share a name, keeps unlocated places such as Eden in the list, and shows John Mark’s return to Jerusalem on his own map.
- The reader’s **Lexicon** panel can show a word’s Greek, Hebrew, or Aramaic form at each verified occurrence. For example, BSB 1 John 2:1 shows *ἁμάρτητε* beside “you will not sin” and *ἁμάρτῃ* beside “does sin.” Each form comes from its own cited source row, and the English keeps the negation.
- Greek word-order checks correct passages including **1 Corinthians 15:19** in the Textus Receptus and Byzantine editions. Comparisons label unresolved readings. The Masoretic interlinear identifies supplied Hebrew forms, and the Septuagint interlinear shows the Greek with separately mapped translation lines. It flags known gaps in Swete’s digitization.

## [0.4.1] - 2026-11-11

### Added

- **Reading display.** Choose which publisher headings, chapter numbers, and verse numbers appear in the reader. Literary layout uses each translation’s recorded paragraphs and poetry. With two or more translations open, **Compare layout** shows how each edition presents the passage. You can save a different display choice for each translation.
- **Speaker guides and passage outlines.** Optional guides identify the speaker and show the supporting passage or edition marking. Explore the generations in Matthew 1 or follow the speakers and the letter in Acts 15. The guides sit alongside the published text.
- **Passage context and personal maps.** Select a verse or passage and open **Context** to see its people, places, events, and references. Open the atlas from a passage or a person’s profile. The first reviewed maps cover 26 people. Numbered stops trace journeys such as Paul’s in Acts 13 and Ruth and Naomi’s in Ruth 1. Optional dotted lines show the order of the stops.

### Fixed

- **The atlas now reaches all 1,274 places in its catalog.** Selecting Rome, Athens, or Corinth centers the map. All 22 places with unknown coordinates have searchable entries, so Nod still opens Genesis 4:16. Alternate names, cited references, and location notes help distinguish places with the same name and identify proposed sites.
- **Map navigation and historical boundaries.** Pan and zoom follow the pointer across different window sizes. The historical slider moves directly from 1 BC to AD 1 and labels its hand-drawn boundaries as approximate.
- **Parallel translation selection.** Choosing an edition already open in another column swaps the two columns, so each side of the comparison shows a distinct translation.

## [0.4.0] - 2026-11-11

The Words tab now lets you follow a Hebrew, Aramaic, or Greek word from its dictionary entry to the exact forms and verses behind its frequency map.

### Added

- **Word frequency in the Words tab.** Each entry has a map of its recorded uses in the selected original-language edition. Start with all forms together or choose a form, then follow a book and chapter to its highlighted occurrences. The map distinguishes an edition with no recorded matches from a gap in source tagging.
- **Compare restored words.** Hover over a restored word to see each translation’s published wording. Where the app cannot verify the exact word, it shows the verse for context. Open Source-word evidence to inspect the original form and the publisher’s record.
- **Study backup and restore.** Move your verse notes, highlights, bookmarks, learning progress, imported translations, notebook files, assistant documents and reading preferences to another installation.
- **Browse every result.** Search, the Words browser and the concordance now let you page through matches. Search also covers imported Bible text and Greek New Testament editions.

### Fixed

- **Missing Hebrew dictionary cards.** Dictionary references with a leading zero now open the right entry: the **H02** link under *Abba* opens **H2**, Aramaic for “father.” Words, the interlinear, and vocabulary cards also show the bundled scholarly entry when a word or grammatical component has no historical Strong’s entry. Hebrew dictionary search accepts spellings without vowel points.
- **Complete Julia Smith text on every platform.** Installers now use the same verified 31,102-verse text. The build checks that every expected verse is present before publishing.
- **Source words.** All 45 lexical entries in Restore words use fixed source spellings. The reader shows YHWH for the verified four-letter name and the attested transliteration for other selected words. It keeps the published wording for pronouns, ambiguous meanings and forms whose prefixes or suffixes would duplicate the surrounding grammar. Copying a passage or asking the assistant about it uses the published translation.

- **Missing Hebrew and Greek passages.** The original-language importer now reads alternate verse numbering, edition-specific readings and moved words. This restores Hebrew Psalm 51 and the closing verses of Romans. English and Septuagint parallels now align corresponding passages and show their native references.
- **Protect notebook edits and verse notes.** A detached window saves to the folder it opened, conflicting edits can be recovered, and an unsuccessful translation import rolls back before later notes are saved.
- **More accurate study tools.** Strong’s searches respect the selected translation and testament. Hebrew lessons display words in reading order, and language switches start the appropriate quiz or flashcard session.
- **Assistant sources.** Naming a passage retrieves its text in the selected translation. The PDF importer reads text using the installed parser.

## [0.3.1] - 2026-09-25

This maintenance release makes everyday study more reliable, with particular care for notebook
edits, verse navigation, and the results shown in the study pane.

### Fixed

- **Notebook edits survive quick file switches.** Changing notes now waits for the latest edits
  to save, and a late file load cannot replace the note you are currently editing. Closing a
  window also waits for pending edits; if saving fails, the draft stays open with an error.
- **Creating a note no longer overwrites an existing one.** Reusing a note's name now asks you to
  choose a different name instead of erasing the original text.
- **Search and cross-references stay with your current selection.** Late results for an earlier
  query or verse are ignored. Clearing a search clears its loading state too, and a failed lookup
  offers a retry instead of appearing to have no results.
- **Verse links reach the right passage.** Navigation waits for the destination chapter before
  scrolling and highlighting the requested verse, including in the interlinear reader. Selected
  verse context stays in sync, while notes, highlights, and open verse menus no longer carry over
  into the wrong chapter.
- **Inferred translation rows appear in the interlinear.** Word alignments for translations such
  as the ASV, WEB, and Young's were available in the database but could be hidden by the reader.
  The reader now displays those returned alignments.
- **Closed drawers stay out of keyboard navigation.** Off-screen assistant and notebook controls
  no longer receive keyboard focus or appear to assistive technology.

### Changed

- **Clearer notebook save feedback.** The editor distinguishes loading, unsaved changes, saving,
  saved, and failed saves, and lets you retry a failed save without losing your draft.
- **Better use of narrow reading panes.** Interlinear controls wrap to keep translation choices
  reachable. Search counts show when only the first portion of the results is displayed.

## [0.3.0] - 2026-09-21

### Added

- **Updates now download inside the app.** When a new version is out, the bar at the top of the
  window offers **Download**: the installer is fetched into your Downloads folder, with a progress
  bar, while you carry on reading. Nothing is installed for you — when you're ready, quit Open
  Bible Study, open the file and replace your copy. This matters most on a Mac, where the system
  won't let a running app replace itself, so until now you had to stop what you were doing and go
  fetch a 300 MB file in a browser. Downloading in your browser is still one click away, and the
  update check can still be switched off completely.

- **A plain-language account of Quick Replace in the About screen.** Quick Replace changes the
  words of Scripture on screen, so it now explains itself: what it swaps, what it leaves untouched,
  the one word it drops and the reason, that the stored translation is never edited, and that word
  links in some translations are inferred by this project rather than scholarship.

### Fixed

- **Quick Replace was deleting the words around a divine name.** "The day of the LORD is near" came
  out as "the Day Yahweh is near" — the "of" simply vanished. Translations like the Berean link a
  whole English phrase ("of the LORD") to a single Hebrew word, and the substitution was swallowing
  the entire phrase instead of just the name. Now only the name is replaced and everything around
  it stays, so it reads "the Day of Yahweh is near". With Quick Replace switched on, roughly one
  verse in nine reads differently from before, and in every case it is a word restored that should
  never have gone missing.

- **The King James read "the day of the Yahweh".** The other half of the same fault. The King James
  tags one word at a time, so its "the" sat in a word of its own and survived a substitution it
  should not have. Hebrew never writes the definite article in front of this name, so it is now
  dropped — in 6,586 places. Titles that Hebrew *does* write with "the" keep theirs, so "the God"
  still reads "the Elohim".

- **"The most high" came out as "the most Elyon"** in 16 verses of the King James, where that title
  is likewise split across two tagged words. It now reads "Elyon".

- **Stray spacing around replaced words.** A replacement next to a quotation mark or a bracket could
  leave a gap behind it, and in the Geneva Bible — which spells "them" as "the" — a pronoun could be
  removed by mistake. Every verse of all eight translations was checked: no word is lost, and no
  spacing appears that the translation did not already have.

### Changed

- **The update check now describes downloading too.** This app is offline-first, and the once-a-day
  update check was the only thing it ever sent over the network. Choosing to download an update is
  now a second one. The About screen and the install guide say so plainly. Nothing about you is
  ever sent, the app never runs an installer for you, and turning the check off stops all of it.

## [0.2.5] - 2026-09-21

### Fixed

- **Inferred word mappings now reach the interlinear and the concordance.** 0.2.3 said the ASV,
  WEB, Young's, Julia Smith, Tyndale, Geneva and Wycliffe had gained word-by-word interlinear
  alignment and concordance lookup. Clicking a word for its lexicon entry did work, but those two
  did not — the inferred tags were only ever read by the reader. They now work everywhere: stacking
  one of those translations under the interlinear aligns it word-for-word against the Greek or
  Hebrew, and the concordance follows whichever translation you're reading rather than always
  showing the King James. Where a translation has no word data at all, the concordance falls back
  to the KJV and says so.

- **Quick Replace no longer replaces the wrong sense of a word.** A Strong's number can carry more
  than one meaning — H5945 is the divine title "Most High" *and* the ordinary adjective "upper" —
  and replacing on the number alone rewrote both, turning an upper chamber into an "Elyon" chamber.
  Each replacement now knows which English words it applies to, so the divine title is replaced and
  the everyday adjective is left alone. This affected the King James too, whose word tagging is
  professional: it was never a fault of the inferred mappings. About 11% of replacements were wrong
  this way and are now left as written; the correct ones are unchanged.

- **Uneven word spacing while Quick Replace is on.** Justified text stretches the gaps between
  words to reach the margin, and replacing a phrase like "of the LORD" with a single word removes
  spaces from the line, forcing what remains to stretch further — which read as odd padding around
  replaced words. The reader now left-aligns while replacements are active, as it already did when
  Strong's numbers are shown.

- **macOS install instructions.** They recommended right-click → Open first, which does not
  reliably clear the prompt on current macOS for an app signed the way this one is. They now lead
  with System Settings → Privacy & Security → Open Anyway, and give the Terminal command that
  always works.

## [0.2.4] - 2026-09-20

### Fixed

- **Quick Replace no longer repeats a name.** In the translations that use the new inferred word
  mappings — the ASV, WEB, Young's, Julia Smith, Tyndale, Geneva and Wycliffe — a divine name could
  appear two or three times in a row: "the word **Yahweh Yahweh** unto me", "**Adonai Adonai**
  Jehovah". The cause was in 0.2.3: where the Berean treats a phrase like "of the LORD" as a single
  unit standing for one Hebrew word, the app was splitting it into separate words and substituting
  the replacement once for each. Phrases that render a single original word are now kept together,
  so the name appears once — while two genuinely separate occurrences still both appear. This
  affected roughly 23,000 verses.

### Changed

- **The translation picker shows full names when the column is wide enough.** "TNT", "GNV" and
  "WYC" told you very little; you'll now see "Tyndale New Testament", "Geneva Bible" and "Wycliffe
  Bible (portions)" unless the column is too narrow to fit them, in which case it falls back to the
  short forms rather than cutting a name off. Hovering always shows the full name.

## [0.2.3] - 2026-09-20

### Added

- **Words are now clickable in every translation, not just two.** Until now only the KJV and the
  Berean carried word-level data, so in the ASV, WEB, Young's, Julia Smith, Tyndale, Geneva and
  Wycliffe every word was inert — no lexicon on click, no Quick Replace, no concordance, no
  word-by-word interlinear. Those translations now have word→Strong's mappings covering **29–71%**
  of their words, depending on how close the wording is to modern English.

  These mappings are **inferred, not scholarship.** They're worked out by matching each verse
  against the Berean Standard Bible, which is professionally aligned to the Greek and Hebrew, and
  they're right about 95% of the time — measured against the KJV's own independent tagging. Because
  they aren't certain, the app shows them differently: an inferred word carries a dotted underline,
  and its Strong's number appears in a lighter italic marked "inferred, not scholarly tagging". The
  KJV and Berean are untouched and still show their real tagging. Where the evidence is ambiguous,
  a word is left untagged rather than guessed at.

- **Geneva Bible (1599).** The Bible of the Reformation and of Shakespeare, and the missing link
  between Tyndale and the King James — much of the KJV's phrasing passed through it. Original 1599
  spelling.

- **Wycliffe Bible (c. 1395), surviving portions.** The earliest English Bible, translated from the
  Latin Vulgate roughly 140 years before Tyndale. Only the Pentateuch and the four Gospels are
  available in a public-domain form, so those nine books are what's included; the rest of the Bible
  shows as unavailable in this translation. Middle English throughout —
  "For God louede so the world, that he yaf his oon bigetun sone."

  With these two, the app now carries the English Bible's whole family line: Wycliffe (1395) →
  Tyndale (1534) → Geneva (1599) → King James (1769) → ASV (1901) → World English Bible.

## [0.2.2] - 2026-09-20

### Added

- **Tyndale New Testament (1534).** The first English New Testament translated directly from Greek,
  and the source of most of the King James wording that followed it — reading the two side by side
  shows you where the English Bible actually came from. Two things to know before you open it: it is
  **New Testament only**, and it keeps Tyndale's original spelling ("For God so loveth the worlde
  that he hath geven his only sonne… but shuld have everlastinge lyfe"), so it is here for historical
  comparison rather than everyday reading. Searching still works for most words, since the search
  matches word beginnings, but exact modern spellings will sometimes miss.

  Worth looking up: 1 Corinthians 13, where Tyndale writes **love** and the KJV writes *charity*.

  Old Testament chapters show as unavailable, since Tyndale never finished translating them.

## [0.2.1] - 2026-08-11

### Added

- **American Standard Version (1901).** The ancestor of the NASB, ESV and the World English Bible
  already included here, added for comparison rather than for easy reading. It renders the divine
  name as "Jehovah" (5,821 verses, against 7 in the KJV), transliterates *Sheol* and *Hades* instead
  of flattening both to "hell", and follows the critical text — so reading it beside the KJV shows
  you, verse by verse, where the two textual traditions differ. It uses KJV verse numbering, so it
  lines up in a parallel column.

### Fixed

- **macOS no longer reports the app as "damaged".** Downloads were arriving with an invalid
  signature, so macOS refused them outright with a dialog whose only real button was *Move to
  Trash* — and the usual right-click → Open workaround could not clear it. The app is now signed,
  so you get the ordinary "unidentified developer" warning instead, which right-click → **Open**
  clears in one step. (The warning itself can only be removed with a paid Apple Developer
  certificate.) If you already have 0.2.0 installed and stuck, 0.2.1 fixes it.
- **Install instructions corrected.** They previously advertised an Intel Mac download that has
  never existed — the published Mac build is Apple Silicon only — and recommended a workaround that
  could not work on the affected versions.

## [0.2.0] - 2026-08-11

### Added

- **Update notifications.** The app can now tell you when a newer version has been released, with a
  one-click button that opens the right installer for your computer. It asks GitHub at most once a
  day, sends nothing about you, and stays completely silent when you're offline. There's a switch
  for it (and a "Check now" button) under **About** — turn it off and the app makes no network
  request at all. Everything else remains fully offline.

### Fixed

- **Scripture text is no longer altered when Strong's numbers or Quick Replace are switched on.**
  The reader builds those views from word-level tagging data, and that data came from third-party
  sources with real gaps — so roughly 3,000 KJV verses silently lost their last word or two (Acts
  3:1 ended "…being the ninth", dropping "hour."), Psalm superscriptions appeared as raw
  `[[Shiggaion of David…]]` markup, and the Berean text showed translator brackets and `. . .`
  placeholders. The word tagging is now reconciled against the actual verse text at build time, so
  what you read is identical whether or not the study layers are on. Verified across all 62,000+
  tagged verses, and locked in by a build-time check.
- **Stray paragraph marks removed from the KJV.** About 2,970 verses began with a leftover `¶`.
- **Semantic search index reported nonsense for most translations.** Progress was measured against
  the KJV's verse count no matter which text you'd indexed, so the Masoretic Hebrew and Septuagint
  could never reach "done" and kept offering to rebuild. It also marched to 100% and stored nothing
  when the embedding model wasn't ready; it now says what went wrong.
- **Vocabulary reviews stopped disappearing.** Flashcards only looked at the 200 most frequent
  words, so any word you'd learned beyond that vanished from your review queue. Words you already
  know are no longer reshuffled in as new.
- **Drills no longer show the correct answer twice** when two words share a definition.
- **Searching now matches word beginnings**, so "love" finds "loved" and "loveth" (281 → 442 KJV
  verses).
- **Concordance highlighting** no longer breaks apart phrases containing a comma.
- **Original-language words written with look-alike Latin letters are findable again.** The
  Septuagint transcription substitutes Latin letters inside some Greek words ("Ισραὴλ") and carries
  printed-page section numbers; both made those words impossible to look up. The displayed text is
  untouched — only the search key is normalised.
- Clicking a word no longer flashes "No lexicon entry found" before the entry loads.
- A verse opened from search now scrolls into view in every parallel column, not just one.
- A deleted imported translation left in a side-by-side column no longer leaves a dead panel.
- Zooming the map with the scroll wheel no longer scrolls the page behind it.
- The notebook no longer risks overwriting itself when open in both the drawer and its own window.
- Asking the AI to edit a note can no longer interrupt an answer the assistant is still writing.

## [0.1.2] - 2026-08-10

### Added
- **Learn tab (Biblical Greek & Hebrew).** A new left-rail activity with four modules:
  - **Alphabet** — browsable Greek/Hebrew letter charts with a name/sound quiz.
  - **Vocabulary** — flashcards with **spaced repetition (SM-2)**, drawn from the most frequent
    words in the tagged Greek New Testament and Hebrew Old Testament.
  - **Drills** — multiple-choice "what does this word mean?" recognition practice.
  - **Grammar** — original, inductive "read real Greek/Hebrew early" courses (12 lessons each).
    Every lesson pairs a small grammar point with a **real verse rendered live from the tagged
    Scripture**, where you tap any word to reveal its transliteration, gloss, and parsing. The
    Greek course builds to reading John 3:16; the Hebrew course to the Shema and Genesis 1:1.
    Your review schedule and lesson progress are saved.
- **Cross-references.** A new **Cross-refs** study tab shows related passages for the selected
  verse, from the public-domain Treasury of Scripture Knowledge (~345,000 links).
- **Notebook.** Free-form Markdown notes saved to a local folder you choose. Notes are editable by
  hand and by the assistant — "Ask AI to edit" returns a proposal you explicitly **Apply** or
  **Insert**; the assistant never writes to your files on its own. It can also **pop out into its own
  movable window** so you can keep it beside the reader.
- **Reading history & bookmarks.** A top-bar menu remembers the chapters you've read and lets you
  save named bookmarks.
- **Export.** Save all your notes and highlights to a Markdown file.
- **Assistant awareness.** The study assistant now automatically knows the passage you have open
  (and any place or person you've selected), so you can ask about "this verse" or "here."
- **Map kingdoms overlay.** An optional, clearly-labeled *approximate* overlay of biblical empires
  (Egypt through Rome) that changes with a year slider.

### Changed
- **Editable assistant prompt.** The assistant's system prompt now lives in plain Markdown files
  under `src/main/ai/prompts/` — edit them (or drop a `system-prompt.md` in the app's data folder)
  to change how it behaves, with no code changes.
- **More accurate map.** The map projection is now latitude-corrected, so cities sit accurately on
  the coastlines instead of being stretched ~19% too wide.
- **Family view.** A person's verse references are now grouped by book, so long lists are easy to
  scan.
- **Regions and rivers on the map** (Galilee, the Jordan, the Euphrates…) are now shown as clearly
  *approximate* markers and hidden by default — a river or region isn't a single point. Cities and
  settlements still show as exact pins.
- **Study-panel tabs adapt to width** — when the panel is narrow, the longest tab labels collapse to
  their icon (with a tooltip) instead of wrapping.
- User data was migrated to a new schema version (adding bookmarks, history, spaced-repetition, and
  learning progress). Existing notes, highlights, and imported translations are preserved.

### Fixed
- Clicking a word in the reader now opens its lexicon **even when the Strong's numbers are hidden**
  (word-clicking was tied to number visibility).
- Cities are no longer hidden or dimmed by unreliable per-place dates — they always show at their
  exact coordinates.
- Removed a not-useful "filter by year" control from the Timeline (a timeline is already in order).
- The app icon is now used for the window, dock, and taskbar in development and on Linux (packaged
  installers were already correct).
- Added the missing attribution for the Natural Earth map basemap.

## [0.1.1] - 2026-08-09

_Summarized retroactively._ The first broadly feature-complete build: multi-translation reader
(KJV, BSB, WEB, YLT, Julia Smith) with parallel columns and search; original languages (interlinear
with selectable Masoretic, Septuagint, Textus Receptus, Byzantine, and Critical editions); study
tools (Strong's, multi-lexicon BDB/Abbott-Smith/LSJ, concordance, Quick Replace / Divine Names,
TR-vs-Critical apparatus, all-parses view); an opt-in, fully local AI assistant with grounded
Scripture Q&A and RAG; the Genealogies, Timelines, and Maps activities built on the Theographic
knowledge graph; import-your-own translation; and cross-platform installers via version-driven CI.

## [0.1.0] - 2026-08-09

_Summarized retroactively._ Initial release — the core offline reader, original-language tooling,
and the version-driven release pipeline.
