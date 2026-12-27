// A small, authored "how to use Open Bible Study" corpus. The assistant retrieves the relevant
// section(s) by keyword so it can guide the user through the app with real steps rather than
// inventing menus. Kept in sync with the actual UI (TopBar toggles, the right-hand study pane,
// the verse-number menu, and the assistant drawer).

interface GuideSection {
  title: string
  keywords: string // extra synonyms to help matching
  body: string
}

export const APP_GUIDE: GuideSection[] = [
  {
    title: "Go to a verse or passage",
    keywords: "find jump navigate passage picker specific verse chapter range reference",
    body: "Click the current book and chapter in the top toolbar. Choose a verse, use the book and chapter buttons to browse, or type a reference such as 1 Jn 4:7–12 and press Enter. To mark several verses, choose Select range, then the first and last verse. Use End in another chapter for a longer passage. Clear range removes the temporary mark."
  },
  {
    title: "Turn on Strong's numbers",
    keywords: "strongs number lexicon original word define definition dictionary tag",
    body: "Click the Strong's toggle (the superscript-number icon) in the top toolbar to show Strong's numbers over each tagged word. Select a tagged word or its number to open the dictionary and concordance. A dotted underline identifies an inferred link. The selected word’s details show the source form and its evidence when that translation has a verified link for the occurrence."
  },
  {
    title: "See the Greek or Hebrew (interlinear)",
    keywords: "greek hebrew original language interlinear word-by-word literal septuagint masoretic transliteration",
    body: "Click the Interlinear toggle in the top toolbar to show the passage word-by-word with the original Greek or Hebrew, transliteration, Strong's number, and gloss under each word. Choose a base edition and add a translation to compare its wording. The interlinear places verified wording under the corresponding source word. When coverage is incomplete, it also shows the translation’s full verse. The Swete Septuagint supplies Greek text for comparison."
  },
  {
    title: "Set your preferred text order",
    keywords: "global settings authority order rank preference editions source text manuscript textual variants critical byzantine textus receptus qere ketiv",
    body: "Select the gear in the top toolbar to open Settings, choose Original texts, and use the arrows under Preferred text order. On Android, open the settings gear and choose Preferred text order. Choose an order for the Greek New Testament, the Old Testament texts, and the written and read Masoretic forms. The Variants panel and Compare source texts in the reader’s Lexicon show the recorded readings in this order. The automatic interlinear opens your highest-ranked available edition. Each translation’s restored words continue to follow its own verified source links."
  },
  {
    title: "Interlinear: best guess vs all parses",
    keywords: "parse parsing morphology ambiguous forms grammar attested readings",
    body: "In the interlinear, toggle between the single best-guess parse and all Scripture-attested parses for each word. 'All parses' shows every reading a form actually takes across the scholar-tagged editions, with how often each occurs — nothing is machine-generated."
  },
  {
    title: "Compare translations side by side",
    keywords: "parallel translations columns compare versions add column kjv bsb web ylt",
    body: "Use the '+' (add a parallel translation) control in the top toolbar to add columns and read translations side by side. Columns scroll together. Remove a column with the × on its header."
  },
  {
    title: "Read poetry and compare passage layouts",
    keywords: "reading display literary layout poetry indentation paragraph heading superscription speakers quotation structured genealogy letter compare layout",
    body: "Open Reading display above the translation columns. Literary layout, Speaker & quotation notes, and Structured passages are independent switches. Apply them to all translations or choose a particular edition to override the defaults. With two or more columns open, choose Compare layout for a passage. Psalm 23 is a useful example: the BSB and KJV record different line layouts. A missing layout is left plain. Acts 15 includes reviewed speaker notes and a letter outline."
  },
  {
    title: "Map a passage or person",
    keywords: "atlas maps location unknown birthplace journey travel route passage context place map person Paul Ruth Naomi",
    body: "Choose Context in the reader or select a range of verses and choose Context. Map this passage opens its places and supporting verses in the offline atlas. Maps also searches by place name or alias. Map a person lists people with at least one location supported by a cited passage. Their Family profiles have a Map this person button. A place with unknown coordinates still has a reference card. Numbered stops and optional dotted lines show the order given in the passage. Try Paul in Acts 13:13–14 or Ruth and Naomi in Ruth 1."
  },
  {
    title: "Restore source words and the divine name",
    keywords: "restore words replace occurrences original form lexicon panel greek hebrew aramaic agape divine names yahweh yhwh tetragrammaton lord god elohim adonai jehovah",
    body: "Select a word in the reader. The right-hand lexicon panel lets you show its written form wherever the edition has a verified source link. Each occurrence uses its own source row. A translated phrase can keep its wording with the source form beside it. Restore words in the toolbar controls visibility, and Choose words to restore manages your choices. The verified four-letter Hebrew divine name displays as YHWH. Hover over a displayed source form or focus it and press Down Arrow to see the edition’s printed wording. Compare translations shows wording from a shared or explicitly corresponding source occurrence. Editions without that evidence show the full verse. Copies and assistant selections quote the published translation."
  },
  {
    title: "Highlight and take notes",
    keywords: "highlight note annotate color margin verse menu save",
    body: "Click a verse's number to open its menu, then pick a highlight color or 'Add a note'. A note is saved when you choose 'Save note' or close the menu; 'Discard draft' throws away what you typed. Notes and highlights are saved locally and stay with the verse. Your notes and highlights are preserved across app updates."
  },
  {
    title: "Learn Greek or Hebrew",
    keywords: "learn learning lesson lessons course teach beginner 30 thirty day days alphabet flashcards vocabulary drills",
    body: "Open Learn in the left sidebar (Languages in the Library on Android) and choose Greek or Hebrew. For Greek, the 30-day course starts with the letters and John 1:1 and ends with all of 1 John. Each day has a warm-up, short notes, new words, a reading and a check. In the reading, choose Show the English to check yourself and select any Greek word for help. Your place is saved, and a day is one lesson at your own speed. New words also join the spaced reviews in Vocabulary. Alphabet, Vocabulary, Drills and Grammar are there for both languages."
  },
  {
    title: "Back up or restore your study work",
    keywords: "backup restore transfer move computer notebook files bookmarks learning progress",
    body: "Select the gear in the top toolbar to open Settings and choose Study backup. Save backup creates an .obsbackup file. On the destination computer, choose Restore backup and restart. You can find your previous study work in the recovery backup shown before restart."
  },
  {
    title: "Copy a verse",
    keywords: "copy clipboard paste share quote verse text",
    body: "Click a verse's number and choose 'Copy verse' to copy its text with the reference and translation. To copy several verses, select them in the reader and press Ctrl+C, or Cmd+C on a Mac."
  },
  {
    title: "Update the app",
    keywords: "update upgrade version release install latest",
    body: "On desktop, a bar at the top of the reader appears when there is a new version. Choose Download, keep reading, then choose Restart when it suits you. The app saves open notes and reopens as the new version. To look for one yourself, open Settings, then Updates, and choose Check now. Some copies, such as the Linux .deb package, save the installer to your Downloads folder for you to open. On Android, open the settings gear and choose App updates."
  },
  {
    title: "Change the text size",
    keywords: "text size font bigger larger smaller zoom read print",
    body: "Open 'Reading display' above the text, or Settings, and use the two A buttons beside 'Text size'. The size applies to every translation and to the interlinear."
  },
  {
    // Not "light" or "dark": a question about either in the Bible would bring this up.
    title: "Switch the display theme",
    keywords: "theme eink mode appearance",
    body: "Select the gear in the top toolbar to open Settings, then choose Light, Dark or E-ink beside Theme. The sun or moon button in the toolbar also switches to the dark theme and back."
  },
  {
    title: "Choose what the reader shows",
    keywords: "reading display layout numbering headings toggle",
    body: "'Reading display' above the text switches the literary layout, speaker and quotation notes, structured passages and publisher headings. Settings, under Display, also has chapter and verse numbers, and lets you set one translation apart from the rest. On Android, open the settings gear."
  },
  {
    title: "See sources and licenses",
    keywords: "credits attribution license version copyright",
    body: "Select the gear in the top toolbar to open Settings and choose Licenses to see where each text, lexicon and data set comes from. The app's version is at the bottom left of Settings. On Android, open the settings gear, then Backups & files, then Sources and licenses."
  },
  {
    title: "Go to the next or previous chapter",
    keywords: "next previous chapter turn page forward back continue reading",
    body: "Use the chapter names at the top right of the reader, such as 'John 4 ›', or keep scrolling: the next chapter follows on."
  },
  {
    title: "Search the Bible",
    keywords: "search find keyword full text fts phrase lookup reference",
    body: "Use the Search tab in the study pane to find words or phrases across the text. Type a reference such as John 3:16 and press Enter to go there. You can also ask the assistant to find where a theme or term appears — it searches by keyword and, once the semantic index is built, by meaning."
  },
  {
    title: "Read in chronological order",
    keywords: "chronological order reading history timeline sequence canonical",
    body: "Toggle chronological order in the navigation pane to reorder the books by approximate historical sequence instead of the standard canonical order. This changes only the reading order."
  },
  {
    title: "Add your own translation (e.g. ESV, NASB or NKJV)",
    keywords: "import translation esv nkjv nasb module sword crosswire zip mysword esword own copy copyright licensed locked",
    body: "Copyrighted translations such as the ESV, NASB and NKJV are not included. You can import a SWORD, MySword or e-Sword Bible module. Which translations you import is up to you, and so is making sure you have the right to use them. On desktop, open Settings, choose Your translations, then Import. On Android, open the translation list and choose Manage imported translations. The module then appears alongside the built-in translations. Choose a SWORD module as its .zip file. If your browser unpacked it into a folder, compress that folder and choose the new .zip file. Modules installed through e-Sword or MySword are often locked to that program, and a locked module cannot be imported. If you remove one, your highlights in it are kept and return when you import it again."
  },
  {
    title: "Use the study assistant",
    keywords: "assistant ai chat ground question answer cite documents",
    body: "Open the assistant with the sparkle button in the top toolbar. Replies come from the AI server you connected. Keep 'Ground answers in Scripture' on so replies are based on the passages it cites — the citations are clickable and jump to the verse. Use Stop to halt a reply, and Clear to start a new conversation."
  },
  {
    // Everyday words such as "serve", "model", "connect" and "address" stay out of the title and
    // keywords, where a single match would attach this to a question about the Bible.
    title: "AI setup for the assistant",
    keywords: "ollama lmstudio llama endpoint api",
    body: "Open the assistant and select the gear at the top, or open Settings and then AI assistant, to change the AI server or its models. Choose Change server to connect to another address. It can be on your own computer or network, such as Ollama, LM Studio or llama.cpp, or an online service with an OpenAI-compatible API. Add an API key only if the server needs it. Your questions, and the passages, notes and document parts used to answer them, are sent to that server. Disconnect stops this."
  },
  {
    title: "Ask the assistant about a specific passage",
    keywords: "ask about selection highlight passage context verse question this",
    body: "Select any text in the reader and click the '✨ Ask' button that appears, or choose 'Ask the assistant' from a verse's menu. The passage is attached as context (shown as an 'About' pill in the assistant) so your question is answered about exactly those verses."
  },
  {
    title: "Add documents for the assistant",
    keywords: "documents pdf notes upload context rag retrieval add file semantic index build",
    body: "In the assistant, open the Documents panel to add your own PDF, text, or Markdown files. Parts of checked documents that match your question are used as context. If your AI server has a search (embedding) model, you can also build a one-time semantic index of the Bible so the assistant can find verses by meaning, not just keywords."
  },
  {
    title: "Scholarly lexicons",
    keywords: "lexicon bdb abbott-smith lsj liddell scott brown driver briggs thayer greek hebrew",
    body: "The lexicon card in the study pane has tabs for the scholarly lexicons — Abbott-Smith and LSJ for Greek, BDB for Hebrew — each showing sense divisions with citations, keyed to the word's Strong's number."
  },
  {
    title: "Word frequency in the Words tab",
    keywords: "heat map heatmap occurrences count distribution concentration inflected forms chapter frequency",
    body: "Open Words, select a lexicon entry, and open Word frequency. All forms of the entry are included by default. Choose a form to see where that spelling and grammatical analysis occur. The book map shows uses per 1,000 tagged words or total uses. Select a book and chapter to see the original words highlighted. Uses and verses are counted separately because a word can occur several times in one verse. Greek editions can be studied separately, regardless of the reading translation."
  }
]

const STOP = new Set(
  (
    'the a an of to in on at and or but is are was how do i my me you your what where when who can could show turn see get use using with for it this that ' +
    // Common in questions about the Bible itself.
    'bible scripture say says said tell does did about cite verses why give mean means explain'
  ).split(' ')
)

function terms(q: string): string[] {
  return [...new Set(q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/))].filter(
    (w) => w.length > 2 && !STOP.has(w)
  )
}

/**
 * Return the guide section(s) most relevant to a how-to question, or [] when the question
 * isn't really about using the app (so Bible Q&A isn't polluted with app-help text).
 */
export function retrieveGuide(query: string, k = 2): { text: string; source: string }[] {
  const ts = terms(query)
  if (!ts.length) return []
  const scored = APP_GUIDE.map((s) => {
    const title = s.title.toLowerCase()
    const kw = s.keywords.toLowerCase()
    const body = s.body.toLowerCase()
    let score = 0
    for (const t of ts) {
      if (title.includes(t)) score += 3
      else if (kw.includes(t)) score += 2
      else if (body.includes(t)) score += 1
    }
    return { s, score }
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  if (!scored.length || scored[0].score < 3) return [] // require a solid match (a title or keyword hit)
  return scored.slice(0, k).map((x) => ({ text: `${x.s.title}\n${x.s.body}`, source: 'App guide' }))
}
