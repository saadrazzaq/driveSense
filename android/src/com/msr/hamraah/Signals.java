package com.msr.hamraah;
import android.content.*; import android.content.pm.*; import android.database.Cursor; import android.os.*; import android.provider.Settings; import java.io.*; import java.util.*; import java.util.regex.*; import java.util.zip.*; import org.json.*;
/** Listens to what the panel tells about the car. It only listens. Lamps are shown only after you have taught them. */
final class Signals extends BroadcastReceiver {
    interface Watcher { void signals(String json); }
    static volatile Watcher watcher; private static Signals one; static synchronized Signals get(Context c) { if (one == null) one = new Signals(c.getApplicationContext()); return one; }
    static final String[] NAMES = {"reverse", "lights", "left", "right", "pedal", "doors", "belt", "brake", "eco", "lane", "collision", "park", "neutral", "drive", "doorfl", "doorfr", "doorrl", "doorrr", "boot"};
    private final Context c; private final Handler main = new Handler(Looper.getMainLooper()); private final Map<String, String> last = new java.util.concurrent.ConcurrentHashMap<String, String>(); private final Set<String> came = new HashSet<String>(); private final Map<String, String> rules = new HashMap<String, String>(); private final Map<String, Boolean> on = new LinkedHashMap<String, Boolean>();
    private Learner learner; private String learning; private boolean scanned;
    private Signals(Context c) { this.c = c; SharedPreferences p = Prefs.of(c); for (String n : NAMES) { String r = p.getString("rule_" + n, null); if (r != null) rules.put(n, r); } Set<String> known = new HashSet<String>(p.getStringSet("actions", new HashSet<String>())); known.add("android.backcar.action.STARTED"); known.add("android.backcar.action.FINISH"); listen(known); main.post(look); }
    private void listen(Set<String> a) { IntentFilter f = new IntentFilter(); for (String s : a) f.addAction(s); try { c.registerReceiver(this, f); } catch (RuntimeException e) { Logs.event(c, "signals", e.toString()); } }
    // ---- names of messages, read from the maker's own apps
    private static final Pattern WORD = Pattern.compile("[a-zA-Z][a-zA-Z0-9_]*(\\.[a-zA-Z0-9_]+){2,8}"), CAR = Pattern.compile("(?i)back_?car|revers|rear|gear|door|light|lamp|illum|brake|belt|canbus|mcu|carinfo|car_?state|acc_?o|vehicle|adas|eco|ir_?key|steer|wheel|swc|key_?(down|event|code|press)");
    private void scan() {
        if (scanned) return; scanned = true; final Set<String> out = new TreeSet<String>();
        for (PackageInfo p : c.getPackageManager().getInstalledPackages(0)) { if ((p.applicationInfo.flags & ApplicationInfo.FLAG_SYSTEM) == 0 || p.packageName.startsWith("com.google.") || p.packageName.startsWith("com.android.")) continue;
            try { ZipFile z = new ZipFile(p.applicationInfo.sourceDir); try { ZipEntry e = z.getEntry("classes.dex"); if (e == null || e.getSize() > 24000000) continue; InputStream i = new BufferedInputStream(z.getInputStream(e), 65536); StringBuilder b = new StringBuilder(); int ch; while ((ch = i.read()) >= 0 && out.size() < 400) { if (ch >= 33 && ch < 127) { if (b.length() < 100) b.append((char) ch); } else { if (b.length() > 9 && b.length() < 95) { String s = b.toString(); Matcher m = WORD.matcher(s); if (m.find() && CAR.matcher(m.group()).find() && !m.group().startsWith("java") && !m.group().startsWith("androidx")) out.add(m.group()); } b.setLength(0); } } i.close(); } finally { z.close(); } } catch (IOException e) { /* this app keeps its names to itself */ } catch (RuntimeException e) { /* same */ } }
        Prefs.of(c).edit().putStringSet("actions", out).apply(); Logs.event(c, "signals", "message names found: " + out.size()); main.post(new Runnable() { public void run() { if (!out.isEmpty()) listen(out); } });
    }
    @Override public void onReceive(Context x, Intent i) {
        String a = String.valueOf(i.getAction()); came.add(a); StringBuilder b = new StringBuilder(a); Bundle e = i.getExtras(); if (e != null) try { for (String k : e.keySet()) { Object v = e.get(k); String s = v instanceof byte[] ? Arrays.toString((byte[]) v) : v instanceof int[] ? Arrays.toString((int[]) v) : String.valueOf(v); last.put("b:" + a + ":" + k, s); if (b.length() < 400) b.append(' ').append(k).append('=').append(s); } } catch (RuntimeException z) { /* cannot be read */ }
        Logs.event(c, "car_message", b.toString()); wheel(a, e);
        for (Map.Entry<String, String> r : rules.entrySet()) { String[] p = r.getValue().split("\\|", -1); if (p[0].equals("a") && p.length == 3) { if (p[1].equals(a)) set(r.getKey(), true); else if (p[2].equals(a)) set(r.getKey(), false); } } check();
    }
    /** A button that comes as a message of the panel, for example com.microntek.irkeyDown with a number. */
    private static final Pattern KEY = Pattern.compile("(?i)ir_?key|steer|wheel|swc|key_?(down|event|code|press)");
    private void wheel(String a, Bundle e) {
        if (!KEY.matcher(a).find() || a.matches("(?i).*key_?up.*")) return; String n = ""; if (e != null) try { for (String k : new TreeSet<String>(e.keySet())) { Object v = e.get(k); if (v instanceof Integer || v instanceof Byte || v instanceof Short || v instanceof String && ((String) v).length() < 24) { n = k + "=" + v; if (k.toLowerCase(Locale.US).contains("key")) break; } } } catch (RuntimeException z) { return; }
        String x = Keys.press(c, "b:" + a + ":" + n, n.isEmpty() ? a.substring(a.lastIndexOf('.') + 1) : n, ""); if (x.isEmpty() || x.equals("same") || x.equals("none")) return; if (x.equals("next") || x.equals("prev") || x.equals("play")) Player.get(c).key(x); else { Keys.Watcher w = Keys.watcher; if (w != null) w.key("", "", x, false); }
    }
    void findKeys() { new Thread("keys") { @Override public void run() { scan(); } }.start(); }
    private static String prop(String k) { try { return (String) Class.forName("android.os.SystemProperties").getMethod("get", String.class).invoke(null, k); } catch (Exception e) { return null; } }
    private String value(String k) { if (k.startsWith("p:")) return prop(k.substring(2)); if (k.startsWith("s:")) try { return Settings.System.getString(c.getContentResolver(), k.substring(2)); } catch (RuntimeException e) { return null; } return last.get(k); }
    private void check() { for (Map.Entry<String, String> r : rules.entrySet()) { String[] p = r.getValue().split("\\|", -1); if (p[0].equals("v") && p.length == 3) { String v = value(p[1]); if (v != null) set(r.getKey(), v.equals(p[2])); } } }
    private final Runnable look = new Runnable() { public void run() { boolean poll = false; for (String r : rules.values()) if (r.startsWith("v|p:") || r.startsWith("v|s:")) poll = true; if (poll) check(); main.postDelayed(this, poll ? 300 : 3000); } };
    private void set(String n, boolean v) { Boolean o = on.put(n, v); if (o == null || o != v) { Logs.event(c, "signal", n + "=" + v); tell(); } }
    boolean door() { for (String n : new String[]{"doors", "doorfl", "doorfr", "doorrl", "doorrr", "boot"}) if (is(n)) return true; return false; }
    boolean is(String n) { Boolean b = on.get(n); return b != null && b; }
    String json() { try { JSONObject o = new JSONObject(), k = new JSONObject(); for (String n : NAMES) { k.put(n, rules.containsKey(n)); if (rules.containsKey(n)) o.put(n, is(n)); } return new JSONObject().put("on", o).put("known", k).toString(); } catch (JSONException e) { return "{}"; } }
    private void tell() { Watcher w = watcher; if (w != null) w.signals(json()); }
    // ---- teaching
    /** Looks several times, because an indicator is off for half of the time. */
    private Map<String, Set<String>> some() { Map<String, Set<String>> m = new HashMap<String, Set<String>>(); for (int i = 0; i < 6; i++) { for (Map.Entry<String, String> e : all().entrySet()) { Set<String> s = m.get(e.getKey()); if (s == null) m.put(e.getKey(), s = new HashSet<String>()); s.add(e.getValue()); } SystemClock.sleep(190); } return m; }
    private Map<String, String> all() {
        Map<String, String> m = new HashMap<String, String>(last);
        try { java.lang.Process p = Runtime.getRuntime().exec("getprop"); BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream())); String s; while ((s = r.readLine()) != null) { Matcher x = Pattern.compile("^\\[(.+?)\\]: \\[(.*)\\]$").matcher(s); if (x.find()) m.put("p:" + x.group(1), x.group(2)); } r.close(); p.destroy(); } catch (IOException e) { /* not allowed here */ }
        try { Cursor q = c.getContentResolver().query(Settings.System.CONTENT_URI, new String[]{"name", "value"}, null, null, null); if (q != null) { while (q.moveToNext()) m.put("s:" + q.getString(0), String.valueOf(q.getString(1))); q.close(); } } catch (RuntimeException e) { /* not allowed here */ }
        return m;
    }
    interface Result { void learned(String name, int step, String state); }
    /** Call once with start, then once after each switch: off, on, off, on. */
    void teach(final String name, final boolean start, final Result r) { new Thread("teach") { @Override public void run() {
        if (start) { scan(); main.post(new Runnable() { public void run() { learner = new Learner(); learning = name; came.clear(); r.learned(name, 0, "go"); } }); return; }
        final Map<String, Set<String>> v = some(); main.post(new Runnable() { public void run() { if (learner == null || !name.equals(learning)) return; boolean end = learner.step(v, came); came.clear(); if (!end) { r.learned(name, 1, "next"); return; } String rule = learner.rule(); learner = null; learning = null; Logs.event(c, "signals", "taught " + name + ": " + rule); if (rule != null) { rules.put(name, rule); Prefs.of(c).edit().putString("rule_" + name, rule).apply(); set(name, true); check(); } r.learned(name, 2, rule == null ? "none" : "ok"); tell(); } });
    } }.start(); }
    void forget(String n) { rules.remove(n); on.remove(n); Prefs.of(c).edit().remove("rule_" + n).apply(); tell(); }
}
