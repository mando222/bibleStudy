package org.openbiblestudy.android;

import android.content.Context;
import androidx.sqlite.SQLiteConnection;
import androidx.sqlite.driver.bundled.BundledSQLiteDriver;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import static org.junit.Assert.*;
import static org.openbiblestudy.android.PersonalStore.*;

@RunWith(AndroidJUnit4.class)
public final class ModuleImportTest {
    @Test public void readsPrintedCharactersAndRollsBackUninterpretableText() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        String profile = "import-test-" + UUID.randomUUID();
        File module = File.createTempFile("encoded-", ".bbl", context.getCacheDir());
        try (PersonalStore store = new PersonalStore(context, profile)) {
            try (InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("encoded.bbl");
                 FileOutputStream out = new FileOutputStream(module)) {
                copy(in, out);
            }
            JSONArray books = new JSONArray().put("Gen");
            String id = store.imports.importFile(module, "encoded.bbl", books, store).getString("id");
            JSONObject ref = new JSONObject().put("translation", id).put("book", "Gen").put("chapter", 1);
            JSONArray verses = store.imports.chapter(ref).getJSONArray("verses");
            JSONArray numbers = (JSONArray) store.handle("importVerseNumbers", ref);
            assertEquals(verses.length(), numbers.length());
            for (int index = 0; index < verses.length(); index++)
                assertEquals(verses.getJSONObject(index).getInt("verse"), numbers.getJSONObject(index).getInt("verse"));
            assertEquals("I am the Α and the Ω.", verses.getJSONObject(0).getString("text"));
            String second = "Α & Ω & café <said> λόγος &lt;.";
            assertEquals(second, verses.getJSONObject(1).getString("text"));
            assertEquals("Less than 2 < 3 and 4 > 3.", verses.getJSONObject(2).getString("text"));
            assertEquals(second, store.imports.search(ref.put("text", "λογος")).getJSONArray("hits").getJSONObject(0).getString("snippet"));
            try (SQLiteConnection db = new BundledSQLiteDriver().open(module.getPath())) {
                exec(db, "INSERT INTO Bible VALUES(1,1,4,'unreadable &unknownName;')");
            }
            Exception error = assertThrows(Exception.class, () -> store.imports.importFile(module, "broken.bbl", books, store));
            assertTrue(error.getMessage(), error.getMessage().contains("Gen 1:4"));
            assertEquals("1", StudyLibrary.scalar(store.db, "SELECT count(*) FROM imported_translations"));
        } finally {
            module.delete();
            remove(folder(context, profile));
        }
    }

    /** The desktop importer runs the same cases in test/studyBackup.test.ts. */
    @Test public void keepsOnlyThePrintedVerseFromModuleMarkup() throws Exception {
        JSONArray cases;
        try (InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("markup.json")) {
            cases = new JSONArray(read(in));
        }
        String[] texts = new String[cases.length()];
        for (int index = 0; index < texts.length; index++) texts[index] = cases.getJSONArray(index).getString(0);
        withStore((context, store) -> {
            JSONArray verses = verses(store, importModule(context, store, "Markup", texts));
            assertEquals(texts.length, verses.length());
            for (int index = 0; index < texts.length; index++)
                assertEquals(cases.getJSONArray(index).getString(1), verses.getJSONObject(index).getString("text"));
        });
    }

    /** The desktop importer reads the same modules in test/swordImport.test.ts. */
    @Test public void readsSwordModulesAtTheirOwnReferences() throws Exception {
        Context assets = InstrumentationRegistry.getInstrumentation().getContext();
        JSONObject samples;
        try (InputStream in = assets.getAssets().open("sword.json")) {
            samples = new JSONObject(read(in));
        }
        assertTrue(samples.length() > 0);
        withStore((context, store) -> {
            for (Iterator<String> names = samples.keys(); names.hasNext(); ) {
                String name = names.next();
                JSONObject sample = samples.getJSONObject(name);
                File module = File.createTempFile("sword-", ".sqlite", context.getCacheDir());
                try {
                    try (InputStream in = assets.getAssets().open(name); FileOutputStream out = new FileOutputStream(module)) {
                        copy(in, out);
                    }
                    JSONObject imported = store.imports.importFile(module, name, new JSONArray(), store);
                    JSONArray expected = sample.getJSONArray("verses");
                    assertEquals(sample.getString("title"), imported.getString("name"));
                    assertEquals(sample.getString("abbrev"), imported.getString("abbrev"));
                    assertEquals(sample.getString("direction"), imported.getString("direction"));
                    assertEquals(expected.length(), imported.getInt("verseCount"));
                    for (int index = 0; index < expected.length(); index++) {
                        JSONArray verse = expected.getJSONArray(index);
                        assertEquals(verse.getString(0) + " " + verse.getInt(1) + ":" + verse.getInt(2),
                                verse.getString(4), StudyLibrary.scalar(store.db,
                                        "SELECT text FROM imported_verses WHERE translation_id=? AND book_id=? AND chapter=? AND verse=?",
                                        imported.getString("id"), verse.getString(0), verse.getInt(1), verse.getInt(2)));
                    }
                } finally {
                    module.delete();
                }
            }
        });
    }

    @Test public void saysWhyASwordModuleCannotBeImported() throws Exception {
        String bible = "[Tiny]\nDataPath=./modules/texts/ztext/tiny/\nModDrv=zText\nCompressType=ZIP\n";
        withStore((context, store) -> {
            refuses(context, store, "locked by its publisher", bible + "CipherKey=\n");
            refuses(context, store, "locked by its publisher", bible + "CipherKey=1234abcd5678efgh\n");
            refuses(context, store, "Synodal verse numbering", bible + "Versification=Synodal\n");
            refuses(context, store, "not a Bible", "[Notes]\nModDrv=zCom\n");
            refuses(context, store, "damaged or incomplete", bible);
            refuses(context, store, "several SWORD modules", bible, bible);
            refuses(context, store, "not a SWORD module");
            assertEquals("0", StudyLibrary.scalar(store.db, "SELECT count(*) FROM imported_translations"));
        });
    }

    private static void refuses(Context context, PersonalStore store, String reason, String... configs) throws Exception {
        File module = File.createTempFile("sword-", ".sqlite", context.getCacheDir());
        try {
            try (ZipOutputStream zip = new ZipOutputStream(new FileOutputStream(module))) {
                zip.putNextEntry(new ZipEntry("readme.txt"));
                for (int index = 0; index < configs.length; index++) {
                    zip.putNextEntry(new ZipEntry("mods.d/module" + index + ".conf"));
                    zip.write(configs[index].getBytes(StandardCharsets.UTF_8));
                }
            }
            Exception error = assertThrows(Exception.class,
                    () -> store.imports.importFile(module, "module.zip", new JSONArray(), store));
            assertTrue(error.getMessage(), error.getMessage().contains(reason));
        } finally {
            module.delete();
        }
    }

    @Test public void highlightsReturnWithTheTranslationTheyMark() throws Exception {
        withStore((context, store) -> {
            String original = importModule(context, store, "Sample Bible", "In the beginning.");
            store.handle("saveHighlight", place(original).put("verse", 1).put("color", "yellow"));
            store.handle("deleteImport", new JSONObject().put("id", original));
            assertEquals(0, verses(store, original).length());
            JSONObject record = new JSONObject(StudyLibrary.scalar(
                    store.db, "SELECT value FROM user_meta WHERE key=?", "removed_import:" + original));
            assertEquals("Sample Bible", record.getString("name"));
            assertEquals("SMP", record.getString("abbrev"));
            assertTrue(record.getLong("removedAt") > 0);

            String other = importModule(context, store, "Another Bible", "In the beginning.");
            assertNotEquals(original, other);
            assertEquals(0, highlights(store, other).length());
            // A failed import must not use up the record.
            assertThrows(Exception.class, () -> importModule(context, store, "Sample Bible", "&unknownName;"));

            assertEquals(original, importModule(context, store, "Sample Bible", "In the beginning, again."));
            assertEquals("In the beginning, again.", verses(store, original).getJSONObject(0).getString("text"));
            assertEquals("yellow", highlights(store, original).getJSONObject(0).getString("color"));
            // A second copy imported alongside starts without them.
            String second = importModule(context, store, "Sample Bible", "In the beginning.");
            assertNotEquals(original, second);
            assertEquals(0, highlights(store, second).length());

            // Nothing to reconnect, so nothing is remembered.
            store.handle("deleteImport", new JSONObject().put("id", second));
            assertEquals("0", StudyLibrary.scalar(
                    store.db, "SELECT count(*) FROM user_meta WHERE key LIKE 'removed_import:%'"));
        });
    }

    @Test public void reconnectsATranslationRemovedOnDesktop() throws Exception {
        withStore((context, store) -> {
            // The record as src/main/db/user.ts writes it, arriving in a restored backup.
            exec(store.db, "INSERT INTO user_meta VALUES('removed_import:imp_desktop',"
                    + "'{\"abbrev\":\"SMP\",\"name\":\"Sample Bible\",\"removedAt\":1766800000000}')");
            assertEquals("imp_desktop", importModule(context, store, "Sample Bible", "In the beginning."));
        });
    }

    private interface Check {
        void run(Context context, PersonalStore store) throws Exception;
    }

    private static void withStore(Check check) throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        String profile = "import-test-" + UUID.randomUUID();
        try (PersonalStore store = new PersonalStore(context, profile)) {
            check.run(context, store);
        } finally {
            remove(folder(context, profile));
        }
    }

    /** Import a made-up module whose Genesis 1 holds these verses. */
    private static String importModule(Context context, PersonalStore store, String title, String... texts)
            throws Exception {
        File module = File.createTempFile("sample-", ".bblx", context.getCacheDir());
        try {
            try (SQLiteConnection db = new BundledSQLiteDriver().open(module.getPath())) {
                exec(db, "CREATE TABLE Details(Title,Abbreviation)");
                exec(db, "INSERT INTO Details VALUES(?,'SMP')", title);
                exec(db, "CREATE TABLE Bible(Book,Chapter,Verse,Scripture)");
                for (int index = 0; index < texts.length; index++)
                    exec(db, "INSERT INTO Bible VALUES(1,1,?,?)", index + 1, texts[index]);
            }
            return store.imports.importFile(module, module.getName(), new JSONArray().put("Gen"), store).getString("id");
        } finally {
            module.delete();
        }
    }

    private static JSONObject place(String translation) throws Exception {
        return new JSONObject().put("translation", translation).put("book", "Gen").put("chapter", 1);
    }

    private static JSONArray verses(PersonalStore store, String translation) throws Exception {
        return store.imports.chapter(place(translation)).getJSONArray("verses");
    }

    private static JSONArray highlights(PersonalStore store, String translation) throws Exception {
        return (JSONArray) store.handle("highlights", place(translation));
    }

    private static void remove(File path) {
        File[] children = path.listFiles();
        if (children != null) for (File child : children) remove(child);
        path.delete();
    }
}
