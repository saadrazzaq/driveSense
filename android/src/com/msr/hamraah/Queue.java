package com.msr.hamraah;
import java.util.*;
/** The order of the songs. Plain Java, so it can be tested without a panel. */
final class Queue {
    private List<String> order = new ArrayList<String>(); private int at = -1; private final Random r;
    Queue(Random r) { this.r = r; }
    static boolean isSong(String name) { String n = name.toLowerCase(Locale.US); return !n.startsWith(".") && n.matches(".*\\.(mp3|m4a|aac|flac|ogg|opus|wav|wma|amr|3gp)$"); }
    /** "03 - My_Song (128 kbps).mp3" becomes "My Song". */
    static String nice(String file) { String s = file.replaceAll("\\.[A-Za-z0-9]{2,4}$", "").replace('_', ' ').replaceAll("(?i)[\\[(][^\\])]*(kbps|www\\.|\\.com|\\.pk|official)[^\\])]*[\\])]", " ").replaceAll("^\\s*\\d{1,3}\\s*[-.)]\\s*", "").replaceAll("\\s+", " ").trim(); return s.isEmpty() ? file : s; }
    void set(List<String> all, String now, boolean shuffle) { order = new ArrayList<String>(all); if (shuffle) { Collections.shuffle(order, r); if (order.remove(now)) order.add(0, now); } at = order.indexOf(now); }
    String step(int d) { if (order.isEmpty()) return null; at = at < 0 ? 0 : ((at + d) % order.size() + order.size()) % order.size(); return order.get(at); }
    int size() { return order.size(); }
}
