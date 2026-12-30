package com.msr.hamraah;
import android.content.*; import android.content.pm.*; import android.database.Cursor; import android.os.*; import android.provider.Settings; import java.io.*; import java.util.*; import java.util.regex.*; import java.util.zip.*; import org.json.*;
/** Listens to what the panel tells about the car. It only listens. Lamps are shown only after you have taught them. */
final class Signals extends BroadcastReceiver {
    interface Watcher { void signals(String json); }
    static volatile Watcher watcher; private static Signals one; static synchronized Signals get(Context c) { if (one == null) one = new Signals(c.getApplicationContext()); return one; }
    static final String[] NAMES = {"reverse", "lights", "left", "right", "pedal", "doors", "belt", "brake", "eco", "lane", "collision", "park", "neutral", "drive", "doorfl", "doorfr", "doorrl", "doorrr", "boot"};
    private final Context c; private final Handler main = new Handler(Looper.getMainLooper()); private final Map<String, String> last = new java.util.concurrent.ConcurrentHashMap<String, String>(); private final Map<String, String> rules = new HashMap<String, String>(); private final Map<String, Boolean> on = new LinkedHashMap<String, Boolean>();
    private volatile Match match; private volatile String learning = ""; private List<Match.Found> found; private int pick; private Result result; private boolean scanned; private final Set<String> blinks = new HashSet<String>();
    private Signals(Context c) { this.c = c; SharedPreferences p = Prefs.of(c); for (String n : NAMES) { String r = p.getString("rule_" + n, null); if (r != null) { rules.put(n, r); if (p.getBoolean("blink_" + n, false)) blinks.add(n); } } Set<String> known = new HashSet<String>(p.getStringSet("actions", new HashSet<String>())); known.add("android.backcar.action.STARTED"); known.add("android.backcar.action.FINISH"); listen(known); main.post(look); }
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
        String a = String.valueOf(i.getAction()); Match mt = match; if (mt != null) mt.message(SystemClock.elapsedRealtime(), a); StringBuilder b = new StringBuilder(a); Bundle e = i.getExtras(); if (e != null) try { for (String k : e.keySet()) { Object v = e.get(k); String s = v instanceof byte[] ? Arrays.toString((byte[]) v) : v instanceof int[] ? Arrays.toString((int[]) v) : String.valueOf(v); last.put("b:" + a + ":" + k, s); if (b.length() < 400) b.append(' ').append(k).append('=').append(s); } } catch (RuntimeException z) { /* cannot be read */ }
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
    private String value(String key) { String k = Match.whole(key), v; if (k.startsWith("p:")) v = prop(k.substring(2)); else if (k.startsWith("s:")) try { v = Settings.System.getString(c.getContentResolver(), k.substring(2)); } catch (RuntimeException e) { return null; } else if (k.startsWith("g:")) try { v = Settings.Global.getString(c.getContentResolver(), k.substring(2)); } catch (RuntimeException e) { return null; } else if (k.startsWith("f:")) v = file(k.substring(2)); else if (k.equals("n:night")) v = night(); else v = last.get(k); return Match.part(key, v); }
    private String night() { return String.valueOf(c.getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK); }
    private static String file(String p) { try { BufferedReader r = new BufferedReader(new FileReader(p)); try { String s = r.readLine(); return s == null ? "" : s.trim(); } finally { r.close(); } } catch (IOException e) { return null; } }
    private void check() { for (Map.Entry<String, String> r : rules.entrySet()) { String[] p = r.getValue().split("\\|", -1); if (p[0].equals("v") && p.length == 3) { String v = value(p[1]); if (v != null) set(r.getKey(), v.equals(p[2])); } } }
    private final Runnable look = new Runnable() { public void run() { int wait = 3000; for (Map.Entry<String, String> r : rules.entrySet()) if (r.getValue().matches("(?s)v\\|[psgfn]:.*")) wait = Math.min(wait, r.getKey().matches("left|right|pedal") ? 110 : 300); if (wait < 3000) check(); main.postDelayed(this, wait); } };
    private void set(String n, boolean v) { Boolean o = on.put(n, v); if (o == null || o != v) { Logs.event(c, "signal", n + "=" + v); tell(); } }
    boolean door() { for (String n : new String[]{"doors", "doorfl", "doorfr", "doorrl", "doorrr", "boot"}) if (is(n)) return true; return false; }
    boolean is(String n) { Boolean b = on.get(n); return b != null && b; }
    String json() { try { JSONObject o = new JSONObject(), k = new JSONObject(); for (String n : NAMES) { k.put(n, rules.containsKey(n)); if (rules.containsKey(n)) o.put(n, is(n)); } JSONObject bl = new JSONObject(); for (String n : blinks) bl.put(n, true); return new JSONObject().put("on", o).put("known", k).put("blinks", bl).toString(); } catch (JSONException e) { return "{}"; } }
    private void tell() { Watcher w = watcher; if (w != null) w.signals(json()); }
    // ---- matching a lamp with the car, live
    private static final String[] PLACES = {"/sys/class/backlight/*/brightness", "/sys/class/leds/*/brightness", "/sys/class/switch/*/state", "/sys/class/gpio/*/value"}; private List<String> files;
    private Map<String, String> all() {
        Map<String, String> m = new HashMap<String, String>(last); m.put("n:night", night());
        try { java.lang.Process p = Runtime.getRuntime().exec("getprop"); BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream())); String s; while ((s = r.readLine()) != null) { Matcher x = PROP.matcher(s); if (x.find()) m.put("p:" + x.group(1), x.group(2)); } r.close(); p.destroy(); } catch (IOException e) { /* not allowed here */ }
        android.net.Uri[] u = {Settings.System.CONTENT_URI, Settings.Global.CONTENT_URI}; for (int i = 0; i < 2; i++) try { Cursor q = c.getContentResolver().query(u[i], new String[]{"name", "value"}, null, null, null); if (q != null) { while (q.moveToNext()) m.put((i == 0 ? "s:" : "g:") + q.getString(0), String.valueOf(q.getString(1))); q.close(); } } catch (RuntimeException e) { /* not allowed here */ }
        if (files == null) { List<String> f = new ArrayList<String>(); for (String p : PLACES) { int i = p.indexOf('*'); File[] d = new File(p.substring(0, i)).listFiles(); if (d != null) for (File x : d) { String n = x.getPath() + p.substring(i + 1); if (f.size() < 60 && file(n) != null) f.add(n); } } files = f; } for (String f : files) { String v = file(f); if (v != null) m.put("f:" + f, v); }
        return m;
    }
    private static final Pattern PROP = Pattern.compile("^\\[(.+?)\\]: \\[(.*)\\]$");
    interface Result { void say(String json); }
    private void say(JSONObject o) { Result r = result; if (r != null) r.say(o.toString()); }
    private void say(String s) { try { say(new JSONObject().put("s", s).put("n", learning)); } catch (JSONException e) { /* plain text */ } }
    /** what: start, on, off, end, next, quit. Always on the main thread. */
    void calib(final String name, String what, Result r) {
        if (what.equals("start")) { result = r; learning = name; found = null; match = null; final Match m = new Match(); new Thread("match") { @Override public void run() { scan(); m.look(SystemClock.elapsedRealtime(), all()); match = m; say("go"); long t0 = SystemClock.elapsedRealtime(), told = 0; int total = 0; List<String> fresh = new ArrayList<String>();
            while (match == m && SystemClock.elapsedRealtime() - t0 < 300000) { long t = SystemClock.elapsedRealtime(); List<String> n = m.look(t, all()); total += n.size(); fresh.addAll(n); if (t - told > 400 && !fresh.isEmpty()) { told = t; try { JSONArray a = new JSONArray(); for (String k : fresh.subList(Math.max(0, fresh.size() - 3), fresh.size())) a.put(k.substring(2)); say(new JSONObject().put("s", "live").put("n", learning).put("total", total).put("names", a)); } catch (JSONException e) { /* plain text */ } fresh.clear(); } SystemClock.sleep(Math.max(20, 140 - (SystemClock.elapsedRealtime() - t))); } } }.start(); return; }
        Match m = match; if (what.equals("quit")) { match = null; result = null; learning = ""; found = null; return; } if (!name.equals(learning)) return;
        if (what.equals("on") || what.equals("off")) { if (m != null) m.mark(SystemClock.elapsedRealtime(), what.equals("on")); return; }
        if (what.equals("end") && m != null) { match = null; found = m.find(); pick = 0; Logs.event(c, "signals", "matching " + name + ": " + found.size() + " fit"); use(name); return; } if (what.equals("next") && found != null) { pick++; use(name); }
    }
    private void use(String name) {
        SharedPreferences.Editor e = Prefs.of(c).edit(); if (pick >= found.size()) { rules.remove(name); blinks.remove(name); on.remove(name); e.remove("rule_" + name).remove("blink_" + name).apply(); say("none"); tell(); return; }
        Match.Found f = found.get(pick); rules.put(name, f.rule); if (f.blinks) blinks.add(name); else blinks.remove(name); on.put(name, false); e.putString("rule_" + name, f.rule).putBoolean("blink_" + name, f.blinks).apply(); Logs.event(c, "signals", name + " = " + f.rule); check(); main.removeCallbacks(look); main.post(look); tell();
        try { say(new JSONObject().put("s", "ok").put("n", name).put("i", pick + 1).put("of", found.size()).put("blinks", f.blinks).put("delay", f.delay).put("key", f.key.substring(Math.min(2, f.key.length())))); } catch (JSONException x) { /* plain text */ }
    }
    void swap(String x, String y) { String a = rules.get(x), b = rules.get(y); boolean p = blinks.contains(x), q = blinks.contains(y); if (a == null || b == null) return; rules.put(x, b); rules.put(y, a); if (q) blinks.add(x); else blinks.remove(x); if (p) blinks.add(y); else blinks.remove(y); on.put(x, false); on.put(y, false); Prefs.of(c).edit().putString("rule_" + x, b).putString("rule_" + y, a).putBoolean("blink_" + x, q).putBoolean("blink_" + y, p).apply(); check(); tell(); }
    void forget(String n) { rules.remove(n); blinks.remove(n); on.remove(n); Prefs.of(c).edit().remove("rule_" + n).remove("blink_" + n).apply(); tell(); }
}
