# Data sources & attribution

The app bundles/derives text and lexical data from the following open sources. The build
pipeline (`npm run db:build`) reads the nine [pinned English edition repositories](../data/editions) and the shared study sources below. Each edition includes an inventory of candidate sources, terms of use, checksums, and coverage by book.

## Bible text

- **helloao "Free Use Bible API"** — <https://bible.helloao.org> — verse text for the King James
  Version (KJV), Berean Standard Bible (BSB), World English Bible (WEB), American Standard Version
  (ASV), and Young's Literal Translation (YLT). These translations are in the Public Domain.
- **American Standard Version (1901)** — via helloao / <https://ebible.org/Scriptures/details.php?id=eng-asv>
  — Public Domain.
- **Tyndale New Testament (1534)** — William Tyndale, via helloao /
  <https://ebible.org/Scriptures/details.php?id=engtnt> — Public Domain. New Testament only,
  in original 1534 spelling.
- **Geneva Bible (1599)** — via helloao / <https://ebible.org/Scriptures/details.php?id=enggnv>
  — Public Domain. Original 1599 spelling.
- **Wycliffe Bible (c. 1395), surviving portions** — via helloao /
  <https://ebible.org/Scriptures/details.php?id=engWycliffe> — Public Domain. The Pentateuch and
  the four Gospels only, in Middle English. (The complete modern-spelling editions are
  CC BY-NC-ND, which this project does not bundle.)
- **Julia E. Smith Translation (1876)** — public-domain Digital Bible Society text from
  <https://studybible.info/JuliaSmith>. The bundled snapshot contains 31,102 verses.

## Derived word mappings

- Word frequency uses the original word and component records in STEPBible TAHOT and TAGNT. The English translations and inferred Septuagint tags do not contribute to these counts. Grammatical labels expand the publisher’s exact codes from [TEHMC and TEGMC](https://github.com/STEPBible/STEPBible-Data/tree/f71b5e51f2d768ae72e3ed69743a7a9df25ef8b5/Morphology%20codes), **CC BY 4.0**, STEPBible / Tyndale House. The app shortens the explanations and retains an unrecognized code as written.

- The inferred word-to-Strong’s mappings for ASV, WEB, YLT, Julia Smith, Tyndale, Geneva and Wycliffe use the Berean alignment and lexical candidates at the mapped passage. The reader marks these links as inferred. The KJV benchmark scores agreement conditional on both sides having a tag. It uses KJV records in its lookup tables. See the [paired evaluation](SCRIPTURE_ACCURACY_AUDIT.md#word-level-accuracy) for the denominators.
- The [WEB](https://ebible.org/details.php?id=engwebp) and [ASV](https://ebible.org/details.php?id=eng-asv) USFM downloads include tags on portions of their English text. Both editions are public domain. Open Bible Study records accepted tags, conflicts, and unresolved matches separately. A source form also requires identifiable occurrence evidence.
- The [CrossWire KJV project](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=KJV) credits Bible Foundation, the KJV2003 volunteers and Maurice Robinson. CrossWire grants use of its work for any purpose and lists GPL as its module distribution license. The KJV data repository identifies the specific OSIS revision and license used in this release.
- The original v0.5.0 restoration links use the inflected form and transliteration on the Berean row aligned to the selected English word. YHWH represents the four Hebrew consonants. KJV restorations also require independent English tagging and an original-language witness. For terms other than YHWH, the KJV and BSB verse wording must agree exactly, and the Masoretic Hebrew/Aramaic or Textus Receptus Greek witness must confirm the specific form. [Berean alignment source](https://bereanbible.com/bsb_tables.tsv)

## Original languages & lexicons

The 0.4.0 word index uses the [July 18 snapshot of STEPBible](https://github.com/STEPBible/STEPBible-Data/tree/f71b5e51f2d768ae72e3ed69743a7a9df25ef8b5). The build checks the publisher files, including the Berean alignment table, against the [recorded SHA-256 digests](../data-pipeline/assets/word-source-hashes.json).

- **STEPBible TAHOT / TAGNT** — <https://github.com/STEPBible/STEPBible-Data> — amalgamated tagged
  Hebrew OT and Greek NT editions. The critical interlinear follows the NA28 readings identified in TAGNT, alongside its Scrivener 1894 and Robinson–Pierpont 2005 readings. The Greek interlinear uses KJV reference keys and retains edition-local references on the tokens. ASV and BSB reverse the contents of Philippians 1:16–17 relative to these study keys. The app maps this verified exception when comparing passages. **CC BY 4.0** (STEPBible / Tyndale House, Cambridge).
- **Greek New Testament word-order checks** — BYZTXT.com, Chilton Book Publishing. The build checks each edition against its own unaccented, one-verse-per-line transcription. Scrivener’s 1894 Textus Receptus is the Trinitarian Bible Society edition. The 2005 Byzantine Textform was edited by Maurice A. Robinson and William G. Pierpont. The app retains the Greek forms, accents and lexical tags supplied by TAGNT and flags unresolved word order. Both transcriptions are in the **public domain**: the byztxt project dedicates [the Scrivener text](https://github.com/byztxt/greektext-scrivener) and [the Byzantine text](https://github.com/byztxt/byzantine-majority-text), and the [editors of the Byzantine text](https://byzantinetext.com/study/editions/robinson-pierpont/) let anyone copy and distribute it. The files are kept in [`data-pipeline/assets/greek-order`](../data-pipeline/assets/greek-order), so a build does not download them. [Publisher’s catalog](https://www.byztxt.com/downloads.html) · [Scrivener archive](https://www.byztxt.com/download/SCR-ASCII.ZIP) · [Byzantine archive](https://www.byztxt.com/download/BYZ-ASCII.ZIP) · [Pinned SHA-256 digests](../data-pipeline/assets/word-source-hashes.json)
- **STEPBible Translators Versification Traditions (TVTMS)** — the app uses the source’s verse equivalences and checks its numbering conditions against the bundled Swete/KJV inventories. Merged, ambiguous and absent passages can have no single equivalent. **CC BY 4.0**, STEPBible / Tyndale House. [Source data](https://github.com/STEPBible/STEPBible-Data/tree/5de0a47f35f0fc13dfe1430d104e5db8a4285f9c/Versification)
- **Septuagint (Swete)** — <https://github.com/nathans/lxx-swete> via Open Greek and Latin /
  First1KGreek — **CC BY-SA 4.0**.
- **OpenScriptures Strong's Greek & Hebrew dictionaries** —
  <https://github.com/openscriptures/strongs> — JSON derived from Strong's Exhaustive Concordance
  (1890/1894, public domain). The JSON compilation is licensed **CC BY-SA** (Open Scriptures).
- **Lexicons: BDB · Abbott-Smith · LSJ (TBESH / TBESG / TFLSJ)** —
  <https://github.com/STEPBible/STEPBible-Data> — keyed to Strong's numbers. **CC BY 4.0**
  (STEPBible / Tyndale House).
- **kaiserlik/kjv** — <https://github.com/kaiserlik/kjv> — KJV text with per-word Strong's numbers,
  used to tag the KJV for the Strong's overlay and concordance.

## Study data (people · places · events · maps)

- **Theographic Bible Metadata** — <https://github.com/robertrouse/theographic-bible-metadata> —
  people, places, and events knowledge graph powering Genealogies, Timelines, and Maps.
  **CC BY-SA 4.0**.
- **OpenBible.info** — <https://www.openbible.info/geo/> — biblical place coordinates (via
  Theographic). **CC BY**.
- **Easton's Bible Dictionary (1897)** — <https://www.ccel.org/ccel/easton/ebd2.html> — public-domain
  person summaries. **Public Domain**.
- **Natural Earth** — <https://www.naturalearthdata.com> — 1:50m land polygons used for the offline
  Maps basemap. **Public Domain**.
- **Treasury of Scripture Knowledge** — cross-references via <https://www.openbible.info/labs/cross-references/>
  (distributed by scrollmapper/bible_databases). **CC BY** (OpenBible.info).
- **Kingdoms overlay** — the approximate empire/kingdom extents shown on the map time slider are
  hand-authored for this project and released **CC0 / public domain**. They are deliberately coarse
  and are not a scholarly boundary source.
- **Reading layouts and edition-supplied speaker markings** come from each named edition's
  [Free Use Bible API source](https://bible.helloao.org/docs/reference/translations/standard.html).
  They are stored separately from the verse text. Paragraphs, poetry, headings, and markings
  are only displayed where that edition supplies them.
- **Reviewed study notes and journeys** are authored for Open Bible Study and distributed under
  the project license. The displayed verse references identify the evidence for each outline,
  speaker attribution, and personal location. Numbered stops indicate sequence, not roads.

## Learn (Greek & Hebrew)

- **30-day Greek course** — the notes, word lists, line-by-line English and questions
  (`src/shared/learn/course/`) are **authored for this project** and distributed under the project
  license. They are not taken from any published course. The Greek text and the word-by-word help are
  rendered live from **STEPBible TAGNT (CC BY 4.0)**, and the translations offered for comparison are
  the ones installed in the app.
- **Greek grammar course** — the interactive "read real Greek early" lessons (explanations,
  vocabulary, exercises) are **authored for this project**. Each lesson's *reading* is a reference
  into the bundled tagged Greek New Testament and is rendered live from that data — the Greek text is
  the NA28 reading as represented by **STEPBible TAGNT (CC BY 4.0)**.
- **Vocabulary & drills** derive word lists from the STEPBible tagged Greek NT and Hebrew OT
  (**CC BY 4.0**, credited above). Alphabet data is authored for this project.

## Not bundled (copyrighted)

- **NKJV** © Thomas Nelson, and **NASB** © The Lockman Foundation, are proprietary and are **not**
  included. People can import SWORD, MySword or e-Sword modules of their own, which stay on their
  device.

---

Attribution for CC BY / CC BY-SA sources will also be surfaced in an in-app About / Credits screen.
