package com.msr.hamraah;
/** Feels braking with the motion sensor of the panel, a second before GPS shows it. How the panel is mounted it finds out by itself from the first drives. Plain Java. */
final class Motion {
    private static final int LAGS = 5, N = 400; private final double[] g = new double[3], a = new double[3]; private final double[][] sum = new double[LAGS][3]; private double power, need; private int count; private boolean first = true; private long at;
    private final double[][] past = new double[N][4]; private int head; double[] ahead; double push; int samples; private boolean on; private double level;
    /** x, y, z of the sensor in m/s2, t in ms. */
    void feel(double x, double y, double z, long t) {
        double[] v = {x, y, z}; if (first) { for (int i = 0; i < 3; i++) g[i] = v[i]; first = false; at = t; } double dt = Math.max(0, Math.min(.5, (t - at) / 1000.0)); at = t; double k = 1 - Math.exp(-dt / 25), q = 1 - Math.exp(-dt / .18), gg = 0, d = 0; for (int i = 0; i < 3; i++) { g[i] += (v[i] - g[i]) * k; gg += g[i] * g[i]; } gg = Math.max(1, gg); for (int i = 0; i < 3; i++) d += (v[i] - g[i]) * g[i]; double[] h = past[head]; for (int i = 0; i < 3; i++) { double w = v[i] - g[i] - g[i] * d / gg; a[i] += (w - a[i]) * q; h[i] = a[i]; } h[3] = t; head = (head + 1) % N; samples++;
        if (ahead != null) push = a[0] * ahead[0] + a[1] * ahead[1] + a[2] * ahead[2];
    }
    /** The change of speed that GPS saw between two fixes, m/s2. from and to in ms. */
    void gps(double acc, long from, long to) {
        if (to - from < 150 || to - from > 2500 || samples < 50) return; if (Math.abs(acc) < .5 || Math.abs(acc) > 8) return; boolean all = true; for (int l = 0; l < LAGS; l++) { double[] m = new double[3]; int c = 0; long f = from - l * 350, e = to - l * 350; for (double[] p : past) if (p[3] >= f && p[3] <= e) { for (int i = 0; i < 3; i++) m[i] += p[i]; c++; } if (c == 0) { all = false; continue; } for (int i = 0; i < 3; i++) sum[l][i] += acc * m[i] / c; } if (!all) return;
        power += acc * acc; count++; double top = 0; int best = 0; for (int l = 0; l < LAGS; l++) { double s = Math.sqrt(sum[l][0] * sum[l][0] + sum[l][1] * sum[l][1] + sum[l][2] * sum[l][2]); if (s > top) { top = s; best = l; } }
        need = top / Math.max(1e-6, power); if (count >= 25 && need > .55 && need < 1.5) { ahead = new double[]{sum[best][0] / top, sum[best][1] / top, sum[best][2] / top}; } else if (count >= 60 && need < .4) ahead = null; if (count > 500) { count /= 2; power /= 2; for (double[] s : sum) for (int i = 0; i < 3; i++) s[i] /= 2; }
    }
    boolean ready() { return ahead != null; }
    /** Is the driver braking? limit in m/s2, for example 1.0 */
    boolean brakes(double limit, boolean moving) { if (ahead == null || !moving) return on = false; if (push < -limit) on = true; else if (push > -limit * .5) on = false; return on; }
}
