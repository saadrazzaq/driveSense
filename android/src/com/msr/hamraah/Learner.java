package com.msr.hamraah;
import java.util.*;
/** Finds which message of the panel belongs to a lamp or gear: it must change with every switch and nothing else fits better. Plain Java. */
final class Learner {
    static final int STEPS = 4; // off, on, off, on
    private final List<Map<String, Set<String>>> seen = new ArrayList<Map<String, Set<String>>>(); private final List<Set<String>> came = new ArrayList<Set<String>>();
    private static final String[] HINT = {"back", "revers", "gear", "light", "lamp", "illum", "door", "belt", "brake", "turn", "eco", "lane", "car", "can", "mcu"};
    static Map<String, Set<String>> once(Map<String, String> m) { Map<String, Set<String>> o = new HashMap<String, Set<String>>(); for (Map.Entry<String, String> e : m.entrySet()) o.put(e.getKey(), new HashSet<String>(Collections.singleton(e.getValue()))); return o; }
    /** values: every value seen in this moment (a blinking lamp has two). actions: names of messages that came since the last step. */
    boolean step(Map<String, Set<String>> values, Set<String> actions) { seen.add(new HashMap<String, Set<String>>(values)); came.add(new HashSet<String>(actions)); return seen.size() == STEPS; }
    private static int fit(String k) { String l = k.toLowerCase(Locale.US); int s = 0; for (String h : HINT) if (l.contains(h)) s += 2; return s; }
    /** "v|key|value when on" or "a|message on|message off", or null when nothing fits. */
    String rule() {
        if (seen.size() < STEPS) return null; String best = null; int top = -1;
        for (Map.Entry<String, Set<String>> e : seen.get(1).entrySet()) for (String on : e.getValue()) { String k = e.getKey(); Set<String> a = seen.get(0).get(k), b = seen.get(2).get(k), d = seen.get(3).get(k); if (a == null) a = b; if (a == null || b == null || d == null || k.indexOf('|') >= 0 || on.length() > 40 || on.indexOf('|') >= 0) continue; if (a.contains(on) || b.contains(on) || !d.contains(on) || a.size() > 1 || !a.equals(b)) continue; int s = fit(k) + (on.matches("true|false|[0-9]{1,3}") ? 3 : 0) + 4; if (s > top) { top = s; best = "v|" + k + "|" + on; } }
        for (String a : came.get(1)) if (came.get(3).contains(a) && !came.get(2).contains(a) && !came.get(0).contains(a)) for (String b : came.get(2)) if (!b.equals(a) && !came.get(1).contains(b) && !came.get(3).contains(b)) { int s = fit(a) + 1; if (s > top) { top = s; best = "a|" + a + "|" + b; } }
        return best;
    }
}
