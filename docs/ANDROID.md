# Android app

Android shares the desktop study library and runs offline, including the first launch. The four tabs keep these tools within reach.

| Tab | What you can do |
| --- | --- |
| Read | Tap the book and chapter between Previous and Next to navigate. This reference keeps its chapter number even when numbers are hidden in the passage. The top toolbar contains the edition selector, Interlinear switch, passage tools, bookmarks, and settings. Tap the edition at the left to open translation bubbles directly beneath the button; the current choice is marked. Tap that same button again, tap outside, or use Back to dismiss the picker without changing translation. Choosing a translation closes it automatically. Manage imported translations from the button at the bottom of that picker. Open Tools → Reading → Parallel translations to add or remove reading columns; choose the edition you want before adding it. On narrow screens the mode switch uses an icon. Open Interlinear options to choose the base text or stack translations. Tools separates Study from Reading controls. Study shows the selected verse and edition, with direct note, highlight, copy, share, context, cross-reference, source-text, and variant actions. Reading includes parallel translations, interlinear mode, and display settings. Reading display controls scripture text size, theme, headings, verse numbers, literary layout, speaker and quotation notes, and structured passages. |
| Search | Search the current translation for English wording, original-script words, or a Strong’s number. Narrow the results to either testament. Open a verse, then press Back to return to your results. |
| Words | Browse Hebrew, Aramaic, and Greek dictionary entries, scholarly lexicons, concordances, and frequency maps. Select a form, book, or chapter to inspect its attested occurrences. |
| Library | Explore the atlas, mapped people and journeys, family relationships, historical events, Greek and Hebrew lessons, vocabulary review, and drills. Open your Markdown notebook and searchable notes and highlights across the Bible here. Passage-specific actions stay in Tools. |

Tap a verse number, or open Tools → Study and choose the verse inline. Note & highlight opens its editor directly; Copy verse and Share verse use the published wording. This works with printed verse numbers hidden. Chapter notes opens all notes in that chapter. Use Parallel translations to compare editions side by side, then open Reading display from that picker to control literary layout, headings, and numbering. These options apply to all translations by default, with saved overrides for an individual edition. Literary layout uses each edition’s own recorded paragraphs and poetry; editions without that data remain plain text. Tap a restored word to see the wording your translation uses at that spot, even when it takes several words. In parallel reading, tap the word in the edition you want to check. Choose **Compare translations** to see the other editions. The atlas can open from a cited passage or person and return to your study. Android uses its document picker for module imports, notebook folders, Markdown export, and study backups. A restored backup opens in a new profile and offers to save the recovery copy. Open Recently deleted in the notebook to restore a deleted file. The phone omits the desktop assistant and its models.

The bookmark button opens bookmarks and reading history from every tab. Use **Settings (gear) → Backups & files** for backup, restore, Markdown export, and source credits. Settings also includes app updates and reading preferences. **Tools → Reading → Reading display** opens just the reading preferences. Manage imported translations from the translation picker.

**Show Strong’s numbers** is one global on/off switch for every reading translation. It displays numbers where word mappings are available. The separate **Layout settings for** selector applies only to layout and study-guide preferences. Phone on/off preferences use switches; grouped word selections keep checkboxes because they can be partly selected, and translation overrides retain Default/On/Off.

**Speaker & quotation notes** (previously Speaker guides) adds small ❝ markers where supported. Open a marker for its explanation and source. For example, KJV and WEB use edition-supplied markings for Jesus in Matthew 5:3; a reviewed note identifies James in Acts 15:13. Coverage varies by translation and passage, and the feature does not alter the verse text.

The phone uses the desktop project's scripture library and restoration rules. In BSB Genesis 4:16, try the verified name display and compare it with the verse's published wording. In BSB 1 John 2:1, open the entry for G264 and enable its verified forms. Both Greek occurrences have the same dictionary entry, but their verse forms differ. The reader preserves the English negation. Verse copy and share use the published translation.

Search accepts English, Greek, Hebrew, and Strong’s numbers. In BSB, `shepherd` includes words such as *shepherds* and returns 114 verses in the current corpus. Searching `"shepherd"` with quotation marks returns 62. Set the order for comparing source texts in Settings. Each translation continues to use its own verified word links.

On an e-ink display, open **Settings (gear) → Display theme → E-ink (high contrast)**. English scripture uses a medium-weight sans serif at your chosen size. Restored words have a solid underline and selected words appear in reverse contrast.

## Update on your phone

Open **Settings (gear) → App updates**. Tap **Check now**, then **Download update** when a newer version appears. The app downloads the APK and shows its progress. If you see **Allow installation**, tap it, grant Open Bible Study permission in Android settings, and return. Tap **Install update** and confirm in Android.

Updating in place preserves your notes, highlights, and reading preferences. Automatic checks on launch are optional. You can always check manually.

## Install for testing

For a published version, choose the versioned APK under Assets on the matching GitHub release. [Android installation guide](INSTALL.md#android)

The current test APK is `dist/android/Open-Bible-Study-Android-test.apk`. Transfer it to your phone and open it. If Android asks, allow the app opening the file to install it. With an Android SDK and a connected test phone, you can also install it from the repository root.

```sh
adb install -r dist/android/Open-Bible-Study-Android-test.apk
```

The first launch extracts and verifies the bundled scripture database in private app storage. Allow space for the extracted database as well as the APK. Updating to a changed corpus temporarily requires space for both extracted copies. Notes and highlights live in a separate, private SQLite database. Reading preferences and location are local to this app. Uninstalling or clearing app data removes your study work. For an in-place update, use an APK signed with the same key.

## Rebuild

Android reads its app version from the desktop project's root `package.json`. Gradle derives the numeric Android version code from the same value. For example, version `0.4.2` produces code `4002`.

Use Node 22.13 or later, JDK 21, and an Android SDK with platform 36. Set `ANDROID_HOME` to the SDK directory and `JAVA_HOME` to the JDK directory. Start in the repository root.

```sh
# Prepare the offline library from the pinned edition data.
git submodule update --init --recursive
npm ci
npm run db:build

npm ci --prefix mobile
npm run sync --prefix mobile
cd android
./gradlew stageTestApk
```

On Windows, use `gradlew.bat stageTestApk`. Each successful build replaces the same test APK in `dist/android`. The first build downloads development dependencies. The resulting APK carries the web reader, SQLite, and the compressed scripture corpus. Study works offline. Checking for updates and downloading a release use the network.

If your SDK user directory is read-only, set `ANDROID_USER_HOME` to a writable, persistent directory before invoking Gradle. This Mac's test build uses `$HOME/Library/Application Support/Open Bible Study Android/sdk-user` so future debug builds can reuse the signing key.

To run the native regression checks against the installed debug APK, connect a test device, return to the repository root and run `node --test mobile/test/native-library.mjs`. Set `ANDROID_SERIAL` when more than one device is attached. The checks use the bundled data to verify distinct Greek forms, the Hebrew divine name, a written/read Hebrew pair, and original-script and English search results.
