package com.msr.hamraah;
import java.util.*;
/** Reads the answers of an ELM327 adapter. Plain Java, tested with real answer formats. */
final class ObdData {
    /** The only questions that are ever asked. All of them read, none changes anything. */
    static final String[] FAST = {"010D", "010C"}, SLOW = {"0105", "012F", "0104", "0142", "015E", "ATRV", "03"};
    double speed = -1, rpm = -1, temp = -99, fuel = -1, load = -1, volt = -1, lph = -1; List<String> codes = new ArrayList<String>(); boolean codesRead;
    static boolean allowed(String q) { return q.matches("01[0-9A-F]{2}|03|ATZ|ATE0|ATL0|ATS0|ATH0|ATSP0|ATRV"); }
    boolean take(String q, String raw) {
        String a = raw.toUpperCase(Locale.US).replaceAll("SEARCHING\\.*", "").replace(">", "");
        if (q.equals("ATRV")) { java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{1,2}\\.\\d{1,2})\\s*V").matcher(a); if (m.find()) { volt = Double.parseDouble(m.group(1)); return true; } return false; }
        if (q.equals("03")) { if (!a.contains("43")) return a.contains("NODATA") || a.contains("NO DATA"); codes = codes(a); codesRead = true; return true; }
        String h = a.replaceAll("[^0-9A-F]", ""), want = "41" + q.substring(2); int i = h.indexOf(want); if (i < 0) return false; String d = h.substring(i + 4); if (d.length() < 2) return false; int x = Integer.parseInt(d.substring(0, 2), 16), y = d.length() >= 4 ? Integer.parseInt(d.substring(2, 4), 16) : -1;
        if (q.equals("010D")) speed = x; else if (q.equals("0105")) temp = x - 40; else if (q.equals("012F")) fuel = x * 100.0 / 255; else if (q.equals("0104")) load = x * 100.0 / 255; else if (y < 0) return false; else if (q.equals("010C")) rpm = (x * 256 + y) / 4.0; else if (q.equals("0142")) volt = (x * 256 + y) / 1000.0; else if (q.equals("015E")) lph = (x * 256 + y) / 20.0; else return false; return true;
    }
    static List<String> codes(String a) {
        LinkedHashSet<String> out = new LinkedHashSet<String>();
        // long answers come in numbered lines: "00A 0:4304..... 1:....."
        String s = a.contains("0:") ? a.replaceAll("(?s)^.*?0:", "").replaceAll("[0-9A-F]:", "") : a; for (String l : a.contains("0:") ? new String[]{s} : s.split("[\\r\\n]+")) { String h = l.replaceAll("[^0-9A-F]", ""); int i = h.indexOf("43"); if (i < 0) continue; h = h.substring(i + 2); int from = a.contains("0:") || h.length() % 4 == 2 ? 2 : 0; int n = from == 2 ? Integer.parseInt(h.substring(0, 2), 16) : 99; for (int k = from; k + 4 <= h.length() && n-- > 0; k += 4) { String c = h.substring(k, k + 4); if (c.equals("0000")) continue; int v = Integer.parseInt(c.substring(0, 1), 16); out.add("PCBU".charAt(v >> 2) + String.valueOf(v & 3) + c.substring(1)); } }
        return new ArrayList<String>(out);
    }
}
