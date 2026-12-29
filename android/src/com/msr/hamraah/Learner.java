package com.msr.hamraah;
import java.util.*;
/** Finds which message of the panel belongs to a lamp or gear: it must change with every switch and nothing else fits better. Plain Java. */
final class Learner {
    static final int STEPS = 4; // off, on, off, on
    private final List<Map<String, String>> seen = new ArrayList<Map<String, String>>(); private final List<Set<String>> came = new ArrayList<Set<String>>();
    private static final String[] HINT = {"back", "revers", "gear", "light", "lamp", "illum", "door", "belt", "brake", "turn", "eco", "lane", "car", "can", "mcu"};
    /** values: all values now. actions: names of messages that came since the last step. */
    boolean step(Map<String, String> values, Set<String> actions) { seen.add(new HashMap<String, String>(values)); came.add(new HashSet<String>(actions)); return seen.size() == STEPS; }
    private static int fit(String k) { String l = k.toLowerCase(Locale.US); int s = 0; for (String h : HINT) if (l.contains(h)) s += 2; return s; }
    /** "v|key|value when on" or "a|message on|message off", or null when nothing fits. */
    String rule() {
        if (seen.size() < STEPS) return null; String best = null; int top = -1;
        for (Map.Entry<String, String> e : seen.get(1).entrySet()) { String k = e.getKey(), on = e.getValue(), off = seen.get(0).get(k); if (off == null) off = seen.get(2).get(k); if (off == null || on.equals(off) || k.indexOf('|') >= 0 || on.length() > 40 || on.indexOf('|') >= 0) continue; if (!off.equals(seen.get(2).get(k)) || !on.equals(seen.get(3).get(k))) continue; int s = fit(k) + (on.matches("true|false|[0-9]{1,3}") ? 3 : 0) + 4; if (s > top) { top = s; best = "v|" + k + "|" + on; } }
        for (String a : came.get(1)) if (came.get(3).contains(a) && !came.get(2).contains(a) && !came.get(0).contains(a)) for (String b : came.get(2)) if (!b.equals(a) && !came.get(1).contains(b) && !came.get(3).contains(b)) { int s = fit(a) + 1; if (s > top) { top = s; best = "a|" + a + "|" + b; } }
        return best;
    }
}
