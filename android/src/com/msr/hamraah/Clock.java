package com.msr.hamraah;
import java.util.TimeZone;
/** The date and time that DriveSense shows and writes. An app may not change the clock of the panel, so this keeps the difference to it. Plain Java. */
final class Clock {
    static final long OLDEST = 1796083200000L, ROUND = 1024L * 7 * 86400000L; // 1 December 2026; the week number of GPS starts again every 1024 weeks and old receivers then show a date of years ago
    static volatile String mode = "gps"; static volatile long offset, shift; static volatile boolean heard, shifted; static volatile TimeZone zone = TimeZone.getDefault(); private static volatile long gps;
    static long now() { return now(System.currentTimeMillis()); }
    static long now(long panel) { return mode.equals("panel") ? panel : panel + offset; }
    /** GPS says it is utc while the panel says panel. Gives back true when the time shown changes. */
    static boolean fix(long utc, long panel) {
        if (utc < 946684800000L) return false; while (utc < OLDEST) utc += ROUND; gps = utc - panel; heard = true; if (mode.equals("panel")) return false; if (mode.equals("hand") && !shifted) { shift = offset - gps; shifted = true; return true; }
        long want = mode.equals("hand") ? gps + shift : gps; if (Math.abs(want - offset) < 1500) return false; offset = want; return true;
    }
    /** how: gps, panel or hand. utc counts only for hand. */
    static void set(String how, long utc, long panel) { mode = how; if (how.equals("hand")) { offset = utc - panel; shifted = heard; shift = heard ? offset - gps : 0; } else if (how.equals("gps")) { offset = heard ? gps : 0; shifted = false; } }
    static void zone(String z) { zone = z.equals("panel") ? TimeZone.getDefault() : TimeZone.getTimeZone("GMT+5"); }
}
