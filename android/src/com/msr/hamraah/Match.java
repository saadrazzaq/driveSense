package com.msr.hamraah;
import java.util.*;
/** Finds what the panel says when a lamp of the car goes on and off. It keeps everything that changed, with its time, and the moments when you pressed. Plain Java. */
final class Match {
    static final long EARLY = 1300, SETTLE = 1800, HOLD = 5000; // a press may come this much late or early, and every state is held for so long
    static final class Found { String rule, key, value; boolean blinks; int score; long delay; }
    private final Map<String, List<Object[]>> line = new HashMap<String, List<Object[]>>(); private final List<Object[]> came = new ArrayList<Object[]>(); private final List<long[]> marks = new ArrayList<long[]>(); private final Set<String> noisy = new HashSet<String>(); private long begin = -1, end;
    private static final String[] HINT = {"back", "revers", "gear", "light", "lamp", "illum", "ill", "door", "belt", "brake", "turn", "eco", "lane", "car", "can", "mcu", "night", "bright"};
    /** One message can hold many lamps: lists are cut into their numbers, and numbers into their bits. */
    static void split(String k, String v, Map<String, String> m) {
        if (v == null) return; m.put(k, v.length() > 60 ? "#" + v.hashCode() : v); if (v.length() < 2) return;
        if (v.charAt(0) == '[' && v.length() < 700) { String[] p = v.substring(1, v.length() - 1).split(","); if (p.length <= 96) for (int i = 0; i < p.length; i++) { String s = p[i].trim(); if (!s.matches("-?\\d{1,9}")) return; m.put(k + "~" + i, s); bits(k + "~" + i, Integer.parseInt(s), m); } } else if (k.startsWith("b:") && v.matches("\\d{1,8}")) bits(k + "~", Integer.parseInt(v), m);
    }
    private static void bits(String k, int n, Map<String, String> m) { int top = n < 0 || n < 256 ? 8 : 24; for (int i = 0; i < top; i++) m.put(k + "." + i, (n >> i & 1) == 1 ? "1" : "0"); }
    /** The value of a part, for example key~3.5 */
    static String part(String key, String v) { int t = key.lastIndexOf('~'); if (v == null) return null; if (t < 0) return v.length() > 60 ? "#" + v.hashCode() : v; Map<String, String> m = new HashMap<String, String>(); split(key.substring(0, t), v, m); return m.get(key); }
    static String whole(String key) { int t = key.lastIndexOf('~'); return t < 0 ? key : key.substring(0, t); }
    /** Everything the panel says at this moment. Gives back what is new since the last look. */
    synchronized List<String> look(long t, Map<String, String> raw) {
        Map<String, String> m = new HashMap<String, String>(); for (Map.Entry<String, String> e : raw.entrySet()) split(e.getKey(), e.getValue(), m); List<String> out = new ArrayList<String>(); boolean first = begin < 0; if (first) begin = t; end = t;
        for (Map.Entry<String, String> e : m.entrySet()) { String k = e.getKey(); if (noisy.contains(k)) continue; List<Object[]> l = line.get(k); if (l == null) { line.put(k, l = new ArrayList<Object[]>()); l.add(new Object[]{first ? begin : t, e.getValue()}); if (!first && k.indexOf('~') < 0) out.add(k); } else if (!l.get(l.size() - 1)[1].equals(e.getValue())) { l.add(new Object[]{t, e.getValue()}); if (k.indexOf('~') < 0 && l.size() < 14) out.add(k); if (l.size() > 400) { noisy.add(k); line.remove(k); } } }
        return out;
    }
    synchronized void message(long t, String a) { if (came.size() < 4000) came.add(new Object[]{t, a}); }
    /** You pressed: the lamp is on, or off, from about now. The lamp is off at the start. */
    synchronized void mark(long t, boolean on) { marks.add(new long[]{t, on ? 1 : 0}); }
    synchronized int marks() { return marks.size(); }
    private Set<String> during(List<Object[]> l, long a, long b) { Set<String> s = new HashSet<String>(); for (int i = 0; i < l.size(); i++) { long f = (Long) l.get(i)[0], to = i + 1 < l.size() ? (Long) l.get(i + 1)[0] : Long.MAX_VALUE; if (f <= b && to > a) s.add((String) l.get(i)[1]); } return s; }
    /** Everything that fits, best first. */
    synchronized List<Found> find() {
        final List<Found> out = new ArrayList<Found>(); int n = marks.size(); if (n < 3 || begin < 0) return out; long[] from = new long[n + 1], to = new long[n + 1]; boolean[] on = new boolean[n + 1]; from[0] = begin; for (int i = 0; i < n; i++) { on[i + 1] = marks.get(i)[1] == 1; from[i + 1] = marks.get(i)[0] + SETTLE; to[i] = marks.get(i)[0] - EARLY; } to[n] = end;
        for (int i = 0; i <= n; i++) if (to[i] < from[i]) to[i] = from[i] = (from[i] + to[i]) / 2;
        for (Map.Entry<String, List<Object[]>> e : line.entrySet()) {
            String k = e.getKey(); List<Object[]> l = e.getValue(); if (l.size() < 2 || k.indexOf('|') >= 0) continue; Set<String> yes = null, no = new HashSet<String>(); boolean blink = false; for (int i = 0; i <= n; i++) { Set<String> s = during(l, from[i], to[i]); if (on[i]) { if (s.size() > 1) blink = true; if (yes == null) yes = s; else yes.retainAll(s); } else no.addAll(s); } if (yes == null) continue; yes.removeAll(no); if (yes.isEmpty() || no.isEmpty()) continue;
            for (String v : yes) { if (v.indexOf('|') >= 0) continue; Found f = new Found(); f.key = k; f.value = v; f.rule = "v|" + k + "|" + v; f.blinks = blink; f.score = 10 + (no.size() == 1 ? 4 : no.size() < 4 ? 1 : -3) + (v.matches("true|false|on|off|-?[0-9]{1,3}") ? 3 : 0) + hint(k) - (yes.size() > 1 ? 2 : 0) - (k.indexOf('~') >= 0 ? 1 : 0) - Math.max(0, l.size() - n - 1) / (blink ? 30 : 3); long sum = 0; int c = 0; for (int i = 0; i < n; i++) if (on[i + 1]) for (Object[] o : l) if (o[1].equals(v) && (Long) o[0] > marks.get(i)[0] - EARLY) { sum += (Long) o[0] - marks.get(i)[0]; c++; break; } f.delay = c == 0 ? 0 : sum / c; out.add(f); }
        }
        // pairs of messages: one when it goes on, another when it goes off
        Map<String, int[]> hit = new HashMap<String, int[]>(); int ons = 0; for (int i = 0; i < n; i++) if (on[i + 1]) ons++; for (Object[] o : came) { int near = -1; for (int i = 0; i < n; i++) if (Math.abs((Long) o[0] - marks.get(i)[0]) < SETTLE) near = i; int[] h = hit.get((String) o[1]); if (h == null) hit.put((String) o[1], h = new int[n + 1]); h[near < 0 ? n : near]++; }
        for (Map.Entry<String, int[]> a : hit.entrySet()) { if (!only(a.getValue(), on, true, n)) continue; for (Map.Entry<String, int[]> b : hit.entrySet()) if (only(b.getValue(), on, false, n)) { Found f = new Found(); f.key = a.getKey(); f.value = ""; f.rule = "a|" + a.getKey() + "|" + b.getKey(); f.score = 11 + hint(a.getKey()); out.add(f); } }
        Collections.sort(out, new Comparator<Found>() { public int compare(Found x, Found y) { return x.score != y.score ? y.score - x.score : x.key.compareTo(y.key); } }); return out.size() > 8 ? new ArrayList<Found>(out.subList(0, 8)) : out;
    }
    private static boolean only(int[] h, boolean[] on, boolean want, int n) { if (h[n] > 0) return false; for (int i = 0; i < n; i++) if ((h[i] > 0) != (on[i + 1] == want)) return false; return true; }
    private static int hint(String k) { String l = k.toLowerCase(Locale.US); int s = 0; for (String h : HINT) if (l.contains(h)) s += 1; return Math.min(4, s); }
}
