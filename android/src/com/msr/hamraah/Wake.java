package com.msr.hamraah;
/** Tells a new start of the car from a screen that was only dark for a moment. Plain Java, so it can be tested. */
final class Wake {
    static final long SLEPT_MS = 60000; private static long offAt = -1;
    static boolean keyOn(String a) { return a.equals("com.fyt.boot.ACCON") || a.equals("com.microntek.bootcheck") || a.equals("com.syu.acc.on"); }
    /** True when the panel wakes after a real pause, not when somebody only darkened the screen for a moment. Plain logic, so it can be tested. */
    static boolean woke(String a, long now) {
        if (a.endsWith("SCREEN_OFF") || a.endsWith("ACCOFF")) { if (offAt < 0) offAt = now; return false; }
        if (!a.endsWith("SCREEN_ON") && !keyOn(a)) return false; boolean w = offAt >= 0 && now - offAt >= SLEPT_MS; offAt = -1; return w;
    }
}
