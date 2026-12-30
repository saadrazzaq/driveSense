package com.msr.hamraah;
/** Is the car really moving? GPS drifts under a roof or between buildings: the place creeps and the speed says 3 to 8 km/h while the car is parked.
 *  A standing car is held at one place until it has clearly driven away. Plain Java, so it can be tested without a car. */
final class Still {
    static final double KMH = 1 / 3.6; private static final int N = 64;
    boolean still = true; double lat, lon, bearing; private double acc = 1e9; private boolean first = true, turned; private long slow, quick, creep, last;
    private final double[] la = new double[N], lo = new double[N]; private final long[] at = new long[N]; private int n;
    static double metres(double a, double b, double c, double d) { double x = (c - a) * 111320, y = (d - b) * 111320 * Math.cos(a * Math.PI / 180); return Math.sqrt(x * x + y * y); }
    /** v m/s and its doubt dv (0 if unknown), place, accuracy in m, t in ms, car: speed from the car in km/h or -1, parked: a taught P or handbrake lamp is on. Returns the speed to use, in m/s. */
    double fix(double v, double dv, double a, double o, double b, double m, long t, double car, boolean parked) {
        if (m <= 0) m = 15; if (last > 0 && t - last > 5000) { slow = quick = creep = 0; n = 0; } last = t; la[n % N] = a; lo[n % N] = o; at[n % N] = t; n++; if (first) { first = false; hold(a, o, m); }
        if (car >= 0) { if (car < 1) { if (!still) hold(a, o, m); } else go(); }
        else if (still) {
            // clearly driving: a speed that drift does not reach, for a second, faster still when the signal is poor
            boolean fast = v > (m <= 12 ? 11 : 16) * KMH && v > 2.5 * dv; quick = fast ? quick == 0 ? t : quick : 0;
            // rolling slowly: a steady crawl that has also left the place by more than the signal can be wrong
            double gone = metres(lat, lon, a, o), e = Math.max(m, Math.min(acc, 30)); boolean slowly = v > 3.5 * KMH && v > 2 * dv && gone > Math.max(9, e * (e <= 6 ? 2 : 4)); creep = slowly ? creep == 0 ? t : creep : 0;
            if (quick > 0 && t - quick >= 900 || !parked && creep > 0 && t - creep >= 1500) go();
            else if (m < acc * .6) hold(a, o, m); // the signal got much better: this is where the car really stands
        } else {
            slow = v < 2.2 * KMH || parked && v < 9 * KMH ? slow == 0 ? t : slow : 0; if (slow > 0 && t - slow >= (parked ? 700 : 1600) || v < 9 * KMH && stuck(t)) hold(a, o, m);
        }
        if (still) return 0; lat = a; lon = o; if (v > 4 * KMH || !turned) { bearing = b; turned = true; } return v;
    }
    private void go() { still = false; slow = quick = creep = 0; }
    private void hold(double a, double o, double m) { still = true; lat = a; lon = o; acc = m; slow = quick = creep = 0; n = 0; }
    /** The speed says slow, but in seven seconds the place has hardly changed. */
    private boolean stuck(long t) { double far = 0; boolean old = false; int k = (n - 1) % N; for (int i = 1; i < Math.min(n, N); i++) { int j = (n - 1 - i) % N; if (t - at[j] > 9000) break; far = Math.max(far, metres(la[k], lo[k], la[j], lo[j])); if (t - at[j] >= 7000) { old = true; break; } } return old && far < 4; }
}
