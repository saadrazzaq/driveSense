package com.msr.hamraah;
/** Decides when the speed tones play: when you go above your limit, then every 30 s, and again after you were 3 km/h below it. */
final class Alarm {
    private boolean over; private long told;
    boolean fix(double kmh, int limit, long t) {
        if (limit <= 0) { over = false; return false; }
        if (kmh <= limit - 3) over = false;
        if (kmh <= limit) return false;
        if (!over || t - told >= 30000) { boolean first = !over; over = true; if (first && told != 0 && t - told < 4000) return false; told = t; return true; }
        return false;
    }
}
