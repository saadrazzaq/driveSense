package com.msr.hamraah;
public class Check {
    static void is(boolean b, String s) { if (!b) throw new AssertionError(s); System.out.println("ok  " + s); }
    public static void main(String[] a) {
        Trip t = new Trip(); long n = 1000; int st = 0; for (int i = 0; i < 60; i++, n += 1000) st += t.fix(0.2, n, .1); is(!t.on && st == 0, "GPS noise while parked starts no trip");
        for (int i = 0; i < 600; i++, n += 1000) st += t.fix(10, n, 10); is(t.on && st == 1, "one trip starts"); is(Math.abs(t.km - 5.97) < .05, "10 min at 36 km/h = " + t.km + " km"); is(Math.abs(t.average() - 36) < .5, "average " + t.average());
        double k = t.km; for (int i = 0; i < 300; i++, n += 1000) st += t.fix(0, n, .3); is(t.on && Math.abs(t.km - k) < .01, "5 min at a signal keeps the trip and adds no distance"); is(Math.abs(t.average() - 36) < .5, "standing time is not in the average");
        t.fix(10, n += 1000, 5000); is(t.km - k < .01, "a GPS jump of 5 km is ignored"); int end = 0; for (int i = 0; i < 700 && end == 0; i++, n += 1000) end = t.fix(0, n, 0); is(end == -1 && !t.on, "trip ends after 10 min parked");
        Alarm al = new Alarm(); int c = 0; long m = 100000; for (int i = 0; i < 20; i++, m += 1000) c += al.fix(59, 60, m) ? 1 : 0; is(c == 0, "silent below the limit"); for (int i = 0; i < 65; i++, m += 1000) c += al.fix(66, 60, m) ? 1 : 0; is(c == 3, "tones at once, then every 30 s"); c = 0; for (int i = 0; i < 20; i++, m += 1000) c += al.fix(i % 2 == 0 ? 61 : 59, 60, m) ? 1 : 0; is(c <= 1, "no nagging around the limit"); is(!al.fix(150, 0, m), "off is off");
        java.util.List<String> l = java.util.Arrays.asList("a", "b", "c", "d"); Queue q = new Queue(new java.util.Random(4)); q.set(l, "d", false); is(q.step(1).equals("a") && q.step(-1).equals("d"), "songs go round"); q.set(l, "b", true); java.util.Set<String> seen = new java.util.HashSet<String>(); seen.add("b"); for (int i = 0; i < 3; i++) seen.add(q.step(1)); is(seen.size() == 4, "shuffle plays every song once"); q.set(new java.util.ArrayList<String>(), "x", true); is(q.step(1) == null, "empty list is safe");
        is(Queue.nice("03 - My_Song (128 kbps).mp3").equals("My Song") && Queue.nice("786.mp3").equals("786"), "clean song names"); is(Queue.isSong("A.MP3") && !Queue.isSong("._a.mp3") && !Queue.isSong("a.jpg"), "only music files");
        String r = "2026-12-29 18:00:00.000,1,36.0,24.860000,67.010000,12,90,4,1000,80,0.10,11"; is(Logs.stripRow(r).equals("2026-12-29 18:00:00.000,1,36.0,4,1000,80,0.10,11"), "shared log has no position"); is(Logs.stripRow("time,uptime_ms,kmh,lat,lon,alt_m,bearing,accuracy_m,gps_gap_ms,gps_delay_ms,accel_ms2,satellites").equals("time,uptime_ms,kmh,accuracy_m,gps_gap_ms,gps_delay_ms,accel_ms2,satellites"), "its heading fits");
    }
}
