package org.openbiblestudy.android;

import java.math.BigInteger;
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Leaves the printed verse from a SWORD, MySword or e-Sword module. Character references are decoded
 * later. Follows src/main/db/moduleMarkup.ts; the files in test/fixtures/imports check both.
 */
final class ModuleMarkup {
    // MySword/theWord paired tags close in a different letter case. Translators' notes (RF…Rf) and
    // section titles (TS…Ts) are printed around the verse, not part of it.
    private static final Pattern NOTES = Pattern.compile("<RF(?:\\s[^>]*)?>.*?<Rf>", Pattern.DOTALL);
    private static final Pattern TITLES = Pattern.compile("<TS\\d?(?:\\s[^>]*)?>.*?<Ts>", Pattern.DOTALL);
    private static final Pattern BREAKS = Pattern.compile("<(?:C[ILM]|P[FI]\\d*)>");
    // Tags whose content is metadata: <S>strong</S>, <m>morph</m>, <n>note</n>, <f>footnote</f>.
    private static final Pattern METADATA =
            Pattern.compile("<(S|m|n|f)>.*?</\\1>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern BLOCK =
            Pattern.compile("</?(?:br|p|div)\\b[^>]*>", Pattern.CASE_INSENSITIVE);
    private static final Pattern TAG = Pattern.compile("</?[a-zA-Z][\\w:-]*(?:\\s[^<>]*)?\\s*/?>");

    private static final Pattern RTF =
            Pattern.compile("\\\\(?:[a-z]|'[0-9a-f]{2}|[\\\\\\{\\}~*_-])", Pattern.CASE_INSENSITIVE);
    private static final Pattern RTF_PART =
            Pattern.compile(
                    "\\\\'([0-9a-fA-F]{2})|\\\\u(-?\\d+) ?|\\\\([a-z]+)(-?\\d+)? ?"
                            + "|\\\\([^a-z])|([\\{\\}])|([^\\\\\\{\\}]+)");
    // Windows-1252 differs from Unicode only in this range (curly quotes, dashes, the euro sign).
    private static final String CP1252 =
            "\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f"
                    + "\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178";
    private static final Map<String, String> RTF_WORDS = new HashMap<>();
    private static final Set<String> RTF_NOT_TEXT =
            new HashSet<>(Arrays.asList("footnote", "fonttbl", "colortbl", "stylesheet", "info", "pict"));

    static {
        for (String space : new String[] {"par", "line", "tab", "sect", "page", "cell", "row"})
            RTF_WORDS.put(space, " ");
        RTF_WORDS.put("emdash", "\u2014");
        RTF_WORDS.put("endash", "\u2013");
        RTF_WORDS.put("lquote", "\u2018");
        RTF_WORDS.put("rquote", "\u2019");
        RTF_WORDS.put("ldblquote", "\u201c");
        RTF_WORDS.put("rdblquote", "\u201d");
        RTF_WORDS.put("bullet", "\u2022");
    }

    private ModuleMarkup() {}

    static String strip(String source) {
        return clean(new RichText().read(source));
    }

    /** SWORD modules name their markup in their settings. */
    static String stripSword(String source, String sourceType, boolean quoteMarks) {
        return clean(sourceType.matches("(?i)OSIS|ThML|TEI") ? xmlText(source, quoteMarks) : source);
    }

    private static String clean(String text) {
        text = NOTES.matcher(text).replaceAll("");
        text = TITLES.matcher(text).replaceAll(" ");
        text = BREAKS.matcher(text).replaceAll(" ");
        text = METADATA.matcher(text).replaceAll("");
        return TAG.matcher(BLOCK.matcher(text).replaceAll(" ")).replaceAll("");
    }

    private static final Pattern XML_PART =
            Pattern.compile(
                    "<(/?)([A-Za-z][\\w:-]*)((?:\\s(?:[^<>\"']|\"[^\"]*\"|'[^']*')*+)?)(/?)>|([^<]+|<)");
    private static final Pattern ENTITY_OR_TEXT = Pattern.compile("&[^;\\s]*;|[^&]+");

    private static String attribute(String tag, String name) {
        Matcher found = Pattern.compile("\\s" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')",
                Pattern.CASE_INSENSITIVE).matcher(tag);
        if (!found.find()) return null;
        return found.group(1) != null ? found.group(1) : found.group(2);
    }

    /** The printed verse from OSIS or ThML, the markup that SWORD modules use. */
    private static String xmlText(String source, boolean quoteMarks) {
        StringBuilder out = new StringBuilder();
        // The note, heading or cross-reference being skipped, which is not verse text.
        String hidden = null;
        int depth = 0;
        boolean divineName = false;
        ArrayDeque<String> quotes = new ArrayDeque<>();
        Matcher part = XML_PART.matcher(source);
        while (part.find()) {
            String text = part.group(5);
            if (text != null) {
                // OSIS writes the divine name as "Lord" and leaves the capitals to the reader.
                if (hidden == null) out.append(divineName ? capitals(text) : text);
                continue;
            }
            boolean closing = !part.group(1).isEmpty();
            String name = part.group(2).toLowerCase(Locale.ROOT), attributes = part.group(3);
            boolean empty = !part.group(4).isEmpty() || attributes.endsWith("/");
            if (hidden != null) {
                if (name.equals(hidden) && !empty) depth += closing ? -1 : 1;
                if (depth == 0) hidden = null;
            } else if (!closing && !empty && isHidden(name, attributes)) {
                hidden = name;
                depth = 1;
                // A heading stands apart from the verse. A note sits inside a sentence.
                if (name.matches("title|div|h\\d")) out.append(' ');
            } else if (name.equals("divinename")) divineName = !closing && !empty;
            else if (name.equals("q") && closing) out.append(quotes.isEmpty() ? "" : quotes.pop());
            else if (name.equals("q") && (!empty || attributes.matches("(?s).*\\s[se]ID\\s*=.*"))) {
                String mark = attribute(attributes, "marker"), level = attribute(attributes, "level");
                if (mark == null) mark = !quoteMarks ? "" : level != null && level.matches("\\d*[02468]") ? "'" : "\"";
                if (!empty) quotes.push(mark);
                out.append(mark);
            } else if (name.equals("milestone")) {
                String type = attribute(attributes, "type"), marker = attribute(attributes, "marker");
                if ("cQuote".equals(type)) out.append(marker == null ? "" : marker);
                else if ("line".equals(type) || "x-p".equals(type)) out.append(' ');
            } else if (name.matches("title|div|p|br|l|lg|lb|list|item|table|row|cell|head")) out.append(' ');
        }
        return out.toString();
    }

    private static boolean isHidden(String name, String attributes) {
        if (name.matches("note|scripref|figure|h[1-6]")) return true;
        // A Psalm's own title belongs to the text. Editors' headings do not, nor do the Hebrew letters
        // above the parts of Psalm 119 or the notes on where each letter was written.
        String type = attribute(attributes, "type");
        if (name.equals("title")) return !"true".equals(attribute(attributes, "canonical")) || "acrostic".equals(type);
        if (name.equals("div") && "colophon".equals(type)) return true;
        String style = attribute(attributes, "class");
        return name.equals("div") && style != null && style.toLowerCase(Locale.ROOT).matches("(?s).*(?:sechead|title).*");
    }

    /** LORD’s, as printed Bibles set it. Character references are decoded later, so they stay as they are. */
    private static String capitals(String text) {
        StringBuilder out = new StringBuilder();
        Matcher part = ENTITY_OR_TEXT.matcher(text);
        while (part.find()) out.append(part.group().startsWith("&") ? part.group() : part.group().toUpperCase(Locale.ROOT));
        return out.toString().replaceAll("([’';])S\\b", "$1s");
    }

    /** e-Sword .bblx modules store Rich Text. Keep the printed words and drop the formatting codes. */
    private static final class RichText {
        private final StringBuilder out = new StringBuilder();
        private int depth;
        // Group depth of a footnote or font table, whose content is not verse text.
        private int hidden = Integer.MAX_VALUE;
        // Characters printed after \\uN for readers without Unicode.
        private int fallback = 1, skip;

        String read(String source) {
            if (!RTF.matcher(source).find()) return source;
            Matcher part = RTF_PART.matcher(source);
            while (part.find()) {
                String hex = part.group(1), unicode = part.group(2), word = part.group(3),
                        value = part.group(4), symbol = part.group(5), brace = part.group(6);
                if (hex != null) {
                    int code = Integer.parseInt(hex, 16);
                    add(String.valueOf(code >= 0x80 && code <= 0x9f ? CP1252.charAt(code - 0x80) : (char) code));
                } else if (unicode != null) {
                    skip = 0;
                    add(String.valueOf((char) number(unicode)));
                    skip = fallback;
                } else if (word != null) {
                    if (word.equals("uc")) fallback = value == null ? 1 : Math.max(0, number(value));
                    else if (RTF_NOT_TEXT.contains(word) && depth > 0) hidden = Math.min(hidden, depth);
                    else if (RTF_WORDS.containsKey(word)) add(RTF_WORDS.get(word));
                } else if (symbol != null) {
                    if (symbol.equals("*") && depth > 0) hidden = Math.min(hidden, depth);
                    else if ("\\{}".contains(symbol)) add(symbol);
                    else if (symbol.equals("_")) add("-");
                    else if (symbol.equals("~") || symbol.trim().isEmpty()) add(" ");
                } else if (brace != null) {
                    skip = 0;
                    if (brace.equals("{")) depth++;
                    else if (depth > 0) {
                        if (depth <= hidden) hidden = Integer.MAX_VALUE;
                        depth--;
                    }
                } else add(part.group(7));
            }
            return out.toString();
        }

        private void add(String text) {
            int length = text.codePointCount(0, text.length()), dropped = Math.min(skip, length);
            skip -= dropped;
            if (depth < hidden) out.append(text, text.offsetByCodePoints(0, dropped), text.length());
        }

        private static int number(String digits) {
            return new BigInteger(digits).intValue();
        }
    }
}
