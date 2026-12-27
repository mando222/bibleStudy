package org.openbiblestudy.android;

import org.json.JSONArray;
import org.json.JSONException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.DataFormatException;
import java.util.zip.Inflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * Reads a zipped SWORD Bible: a settings file in mods.d/ and, for each testament, the text and an
 * index of where each verse lies in it. Follows src/main/db/swordModule.ts;
 * test/fixtures/imports/sword.json checks both.
 */
final class SwordModule {
    private static final String DAMAGED = "This SWORD module is damaged or incomplete.";
    private static final Pattern SETTING =
            Pattern.compile("^\\s*(?:\\[(.+)\\]|([\\w.]+)\\s*=(.*?))\\s*$");

    interface Verses {
        void add(String book, int chapter, int verse, String text) throws Exception;
    }

    private final Map<String, byte[]> files = new HashMap<>();
    private final Map<String, String> settings = new HashMap<>();
    private final JSONArray canon;
    private final Testament old, recent;
    private final String versification;
    final String title, abbreviation;
    final boolean rightToLeft;

    /** kjvVerses holds each book with the number of verses in its chapters. */
    SwordModule(ZipFile zip, JSONArray kjvVerses) throws IOException {
        canon = kjvVerses;
        List<String> configs = new ArrayList<>();
        for (Enumeration<? extends ZipEntry> entries = zip.entries(); entries.hasMoreElements(); ) {
            ZipEntry entry = entries.nextElement();
            String name = entry.getName().replace('\\', '/').toLowerCase(Locale.ROOT);
            if (entry.isDirectory() || name.startsWith("__macosx/") || name.contains("/__macosx/")) continue;
            try (InputStream in = zip.getInputStream(entry)) {
                files.put(name, bytes(in));
            }
            if (name.matches("(?:.*/)?mods\\.d/[^/]+\\.conf")) configs.add(name);
        }
        if (configs.isEmpty())
            throw new IOException("This zip file is not a SWORD module. It should contain a mods.d folder and a modules folder.");
        if (configs.size() > 1)
            throw new IOException("This zip file holds several SWORD modules. Choose a zip file with one.");
        String config = configs.get(0);
        readSettings(decode(files.get(config)));
        // An empty key means the publisher locked it. A filled one still leaves the text encrypted.
        if (settings.containsKey("CipherKey"))
            throw new IOException("This SWORD module is locked by its publisher, so it cannot be imported.");
        String driver = setting("ModDrv", "").toLowerCase(Locale.ROOT);
        if (!driver.matches("(?:raw|z)text4?"))
            throw new IOException("This SWORD module is not a Bible. Choose a Bible text module.");
        versification = setting("Versification", "KJV").toUpperCase(Locale.ROOT);
        if (!versification.matches("(?:KJV|NRSV)A?"))
            throw new IOException("This SWORD module uses the " + setting("Versification", "KJV")
                    + " verse numbering, which cannot be read here yet.");
        String folder = config.substring(0, config.lastIndexOf("mods.d/"))
                + setting("DataPath", "").toLowerCase(Locale.ROOT).replace('\\', '/')
                        .replaceFirst("^(?:\\.?/)+", "").replaceFirst("/*$", "/");
        old = testament(folder + "ot", driver);
        recent = testament(folder + "nt", driver);
        if (old == null && recent == null) throw new IOException(DAMAGED);
        String name = setting("[name]", "");
        title = setting("Description", name).replaceAll("\\s+", " ");
        String abbr = setting("Abbreviation", name.isEmpty() ? title : name);
        abbreviation = abbr.substring(0, Math.min(8, abbr.length()));
        rightToLeft = setting("Direction", "").equalsIgnoreCase("RtoL");
    }

    void read(Verses verses) throws Exception {
        String sourceType = setting("SourceType", "");
        boolean quoteMarks = !setting("OSISqToTick", "").equalsIgnoreCase("false");
        Testament testament = old;
        // The first two entries introduce the module and the testament. Every book and every
        // chapter then has one for its own heading.
        int index = 2;
        for (int b = 0; b < canon.length(); b++) {
            String book = canon.getJSONArray(b).getString(0);
            if (book.equals("Matt")) {
                testament = recent;
                index = 2;
            }
            index++;
            JSONArray chapters = canon.getJSONArray(b).getJSONArray(1);
            for (int chapter = 1; chapter <= chapters.length(); chapter++) {
                index++;
                String previous = "";
                int count = versesIn(book, chapter, chapters.getInt(chapter - 1));
                for (int verse = 1; verse <= count; verse++) {
                    Entry found = testament == null ? null : testament.entry(index);
                    index++;
                    // A translation that joins verses points each of them at the same words. Print them once.
                    if (found == null || found.place.equals(previous)) continue;
                    previous = found.place;
                    verses.add(book, chapter, verse, ModuleMarkup.stripSword(decode(found.bytes), sourceType, quoteMarks));
                }
            }
        }
    }

    /** The index holds only positions, so the module's numbering decides which verse each one is. */
    private int versesIn(String book, int chapter, int kjv) {
        // The New Revised Standard numbering splits two verses. The A in KJVA and NRSVA adds the
        // Apocrypha after Malachi, where it moves nothing else.
        if (versification.startsWith("NRSV")) {
            if (book.equals("3John")) return 15;
            if (book.equals("Rev") && chapter == 12) return 18;
        }
        return kjv;
    }

    private String setting(String key, String fallback) {
        String value = settings.get(key);
        return value == null || value.isEmpty() ? fallback : value;
    }

    private void readSettings(String text) {
        // A backslash at the end of a line continues the value.
        for (String line : text.replaceAll("\\\\\\r?\\n", " ").split("\\r?\\n")) {
            Matcher found = SETTING.matcher(line);
            if (!found.matches()) continue;
            String key = found.group(1) != null ? "[name]" : found.group(2);
            String value = found.group(1) != null ? found.group(1) : found.group(3).trim();
            if (!settings.containsKey(key)) settings.put(key, value);
        }
    }

    /** Modules use UTF-8 or the older Windows-1252, and do not always say which. */
    private static String decode(byte[] bytes) {
        try {
            return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException e) {
            return new String(bytes, Charset.forName("windows-1252"));
        }
    }

    private static byte[] bytes(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[65536];
        for (int read; (read = in.read(buffer)) >= 0; ) out.write(buffer, 0, read);
        return out.toByteArray();
    }

    private static final class Entry {
        /** The same for verses that a translation joins together. */
        final String place;
        final byte[] bytes;

        Entry(String place, byte[] bytes) {
            this.place = place;
            this.bytes = bytes;
        }
    }

    private Testament testament(String path, String driver) throws IOException {
        boolean wide = driver.endsWith("4");
        if (driver.startsWith("raw")) {
            byte[] index = files.get(path + ".vss"), text = files.get(path);
            return index == null || text == null ? null : new Testament(index, null, text, wide);
        }
        // The letter says whether books, chapters or single verses were compressed together.
        for (String letter : new String[] {"b", "c", "v"}) {
            byte[] index = files.get(path + "." + letter + "zv"),
                    blocks = files.get(path + "." + letter + "zs"),
                    text = files.get(path + "." + letter + "zz");
            if (index == null) continue;
            if (blocks == null || text == null) return null;
            String compression = setting("CompressType", "LZSS");
            if (!compression.equalsIgnoreCase("ZIP"))
                throw new IOException("This SWORD module uses " + compression + " compression, which cannot be read here.");
            return new Testament(index, blocks, text, wide);
        }
        return null;
    }

    private static final class Testament {
        private final ByteBuffer index, blocks;
        private final byte[] text;
        private final boolean wide;
        private int open = -1;
        private byte[] block;

        Testament(byte[] index, byte[] blocks, byte[] text, boolean wide) {
            this.index = ByteBuffer.wrap(index).order(ByteOrder.LITTLE_ENDIAN);
            this.blocks = blocks == null ? null : ByteBuffer.wrap(blocks).order(ByteOrder.LITTLE_ENDIAN);
            this.text = text;
            this.wide = wide;
        }

        Entry entry(int number) throws IOException {
            int length = (blocks == null ? 4 : 8) + (wide ? 4 : 2), at = number * length;
            if (at + length > index.capacity()) return null;
            int sizeAt = at + length - (wide ? 4 : 2);
            int size = wide ? index.getInt(sizeAt) : index.getShort(sizeAt) & 0xffff;
            if (size == 0) return null;
            if (blocks == null) {
                int start = index.getInt(at);
                return new Entry(start + ":" + size, slice(text, start, size));
            }
            int wanted = index.getInt(at), start = index.getInt(at + 4);
            if (wanted != open) {
                if (wanted < 0 || (wanted + 1L) * 12 > blocks.capacity()) throw new IOException(DAMAGED);
                block = inflate(slice(text, blocks.getInt(wanted * 12), blocks.getInt(wanted * 12 + 4)));
                open = wanted;
            }
            return new Entry(wanted + ":" + start + ":" + size, slice(block, start, size));
        }

        private static byte[] slice(byte[] bytes, int start, int size) throws IOException {
            if (start < 0 || size < 0 || (long) start + size > bytes.length) throw new IOException(DAMAGED);
            byte[] part = new byte[size];
            System.arraycopy(bytes, start, part, 0, size);
            return part;
        }

        private static byte[] inflate(byte[] packed) throws IOException {
            Inflater inflater = new Inflater();
            try {
                inflater.setInput(packed);
                ByteArrayOutputStream out = new ByteArrayOutputStream(packed.length * 4);
                byte[] buffer = new byte[65536];
                while (!inflater.finished()) {
                    int read = inflater.inflate(buffer);
                    if (read == 0 && !inflater.finished()) throw new IOException(DAMAGED);
                    out.write(buffer, 0, read);
                }
                return out.toByteArray();
            } catch (DataFormatException e) {
                throw new IOException(DAMAGED, e);
            } finally {
                inflater.end();
            }
        }
    }
}
