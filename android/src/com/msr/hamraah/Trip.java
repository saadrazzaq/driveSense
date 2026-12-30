package com.msr.hamraah;
/** Works out when a drive starts and ends, and its numbers. Plain Java, so it can be tested without a car. */
final class Trip {
    static final double START = 5 / 3.6, MOVE = 1.5 / 3.6; static final long END_MS = 600000;
    boolean on; double km, top; long begin, lastMove, movingMs, last; int fast, brakes, starts, turns; private long eventAt; private double bearing = -1; private long bearingAt; private int bent;
    /** Returns 1 when a trip starts, -1 when it ended, else 0. v in m/s, t in ms, metres since the last fix. */
    int fix(double v, long t, double metres) {
        long dt = last == 0 ? 0 : t - last; last = t;
        if (!on) { fast = v >= START ? fast + 1 : 0; if (fast < 3) return 0; on = true; km = 0; brakes = starts = turns = 0; bearing = -1; top = v; begin = lastMove = t; movingMs = 0; fast = 0; return 1; }
        if (t - lastMove > END_MS) { on = false; fast = 0; return -1; }
        if (v > MOVE) { lastMove = t; if (dt > 0 && dt < 5000) { movingMs += dt; } if (metres < 60 * Math.max(1, dt / 1000.0)) km += metres / 1000; }
        top = Math.max(top, v); return 0;
    }
    /** Counts rough moments: 1 hard braking, 2 fast start, 3 sharp turn, 0 nothing. accel in m/s2, v in m/s, b the direction in degrees. */
    int feel(double accel, double v, double b, long t) {
        double side = 0; if (bearing >= 0 && t > bearingAt && t - bearingAt < 2500) { double d = Math.abs(((b - bearing + 540) % 360) - 180) * Math.PI / 180; side = v * d / ((t - bearingAt) / 1000.0); } if (bearing < 0 || t - bearingAt >= 700 || t < bearingAt) { bent = v > 4 && side > 3.6 && side < 12 ? bent + 1 : 0; bearing = b; bearingAt = t; }
        if (!on || t - eventAt < 5000) return 0; int k = accel < -3.4 ? 1 : accel > 3.0 ? 2 : bent >= 2 ? 3 : 0; if (k == 0) return 0; eventAt = t; bent = 0; if (k == 1) brakes++; else if (k == 2) starts++; else turns++; return k;
    }
    int minutes() { return (int) Math.round((lastMove - begin) / 60000.0); }
    double average() { return movingMs < 5000 ? 0 : km / (movingMs / 3600000.0); }
}
