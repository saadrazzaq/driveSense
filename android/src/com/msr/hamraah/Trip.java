package com.msr.hamraah;
/** Works out when a drive starts and ends, and its numbers. Plain Java, so it can be tested without a car. */
final class Trip {
    static final double START = 5 / 3.6, MOVE = 1.5 / 3.6; static final long END_MS = 600000;
    boolean on; double km, top; long begin, lastMove, movingMs, last; int fast;
    /** Returns 1 when a trip starts, -1 when it ended, else 0. v in m/s, t in ms, metres since the last fix. */
    int fix(double v, long t, double metres) {
        long dt = last == 0 ? 0 : t - last; last = t;
        if (!on) { fast = v >= START ? fast + 1 : 0; if (fast < 3) return 0; on = true; km = 0; top = v; begin = lastMove = t; movingMs = 0; fast = 0; return 1; }
        if (t - lastMove > END_MS) { on = false; fast = 0; return -1; }
        if (v > MOVE) { lastMove = t; if (dt > 0 && dt < 5000) { movingMs += dt; } if (metres < 60 * Math.max(1, dt / 1000.0)) km += metres / 1000; }
        top = Math.max(top, v); return 0;
    }
    int minutes() { return (int) Math.round((lastMove - begin) / 60000.0); }
    double average() { return movingMs < 5000 ? 0 : km / (movingMs / 3600000.0); }
}
