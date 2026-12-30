package com.msr.hamraah;
import android.content.*; import android.content.pm.*; import android.net.Uri; import android.os.*; import java.io.*; import java.net.*; import java.security.*; import java.util.*; import org.json.*;
/** Looks for a new version on the project page, loads it in the background and checks it. Installing always needs your tap: Android wants it so.
 *  Android itself also refuses a file that was not signed with the same key as this app. */
final class Updater {
    static final String FROM = "https://raw.githubusercontent.com/saadrazzaq/driveSense/main/release/"; private static final long EVERY = 6 * 3600000L, AGAIN = 20 * 60000L, MOST = 80L << 20;
    private static volatile boolean busy; private static volatile String state = ""; private static volatile long nextAt;
    static boolean cars(Context c) { return c.getPackageName().endsWith(".cars"); }
    static int code(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (PackageManager.NameNotFoundException e) { return 0; } }
    static File apk(Context c) { return new File(c.getFilesDir(), "update/DriveSense.apk"); }
    private static SharedPreferences store(Context c) { return c.getApplicationContext().getSharedPreferences("update", 0); }
    /** What the screen shows: state is latest, checking, loading, ready, failed or empty. */
    static String json(Context c) {
        try { JSONObject o = new JSONObject(store(c).getString("new", "{}")); boolean ready = o.optInt("code") > code(c) && apk(c).exists(); return new JSONObject().put("state", busy ? state : ready ? "ready" : state).put("code", ready ? o.optInt("code") : 0).put("name", o.optString("name")).put("notes", o.optJSONArray("notes") == null ? new JSONArray() : o.optJSONArray("notes")).put("at", store(c).getLong("at", 0)).toString(); } catch (JSONException e) { return "{}"; }
    }
    /** Called every minute. Quiet without internet. */
    static void tick(Context c) { if (Prefs.num(c, "upd", 1) != 0 && SystemClock.elapsedRealtime() >= nextAt) check(c); }
    static void check(final Context x) {
        final Context c = x.getApplicationContext(); synchronized (Updater.class) { if (busy) return; busy = true; } state = "checking"; nextAt = SystemClock.elapsedRealtime() + AGAIN;
        new Thread("update") { @Override public void run() {
            try {
                JSONObject o = new JSONObject(new String(read(FROM + "update.json", 200000), "UTF-8")); store(c).edit().putLong("at", System.currentTimeMillis()).apply();
                if (o.getInt("code") <= code(c)) { state = "latest"; apk(c).delete(); store(c).edit().remove("new").apply(); }
                else {
                    String sum = o.getString(cars(c) ? "cars" : "raize").toLowerCase(Locale.US); File f = apk(c), t = new File(f.getPath() + ".part"); f.getParentFile().mkdirs();
                    if (!f.exists() || !sum.equals(sum(f))) { state = "loading"; f.delete(); try { load(FROM + (cars(c) ? "DriveSense-Cars.apk" : "DriveSense.apk"), t); if (!sum.equals(sum(t))) throw new IOException("the file does not fit its checksum"); PackageInfo p = c.getPackageManager().getPackageArchiveInfo(t.getPath(), 0); if (p == null || !c.getPackageName().equals(p.packageName) || p.versionCode != o.getInt("code")) throw new IOException("this is another app or version"); if (!t.renameTo(f)) throw new IOException("cannot be stored"); } finally { t.delete(); } }
                    store(c).edit().putString("new", o.toString()).apply(); state = "ready"; Logs.event(c, "update", "ready " + o.optString("name"));
                }
                nextAt = SystemClock.elapsedRealtime() + EVERY;
            } catch (Exception e) { state = "failed"; Logs.event(c, "update", "not loaded: " + e); } finally { busy = false; }
        } }.start();
    }
    private static HttpURLConnection open(String u) throws IOException { HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection(); h.setConnectTimeout(12000); h.setReadTimeout(25000); h.setUseCaches(false); if (h.getResponseCode() != 200) { int n = h.getResponseCode(); h.disconnect(); throw new IOException("answer " + n); } return h; }
    private static byte[] read(String u, int most) throws IOException { HttpURLConnection h = open(u); try { ByteArrayOutputStream o = new ByteArrayOutputStream(); copy(h.getInputStream(), o, most); return o.toByteArray(); } finally { h.disconnect(); } }
    private static void load(String u, File t) throws IOException { HttpURLConnection h = open(u); try { OutputStream o = new FileOutputStream(t); try { copy(h.getInputStream(), o, MOST); } finally { o.close(); } } finally { h.disconnect(); } }
    static void copy(InputStream in, OutputStream o, long most) throws IOException { try { byte[] b = new byte[32768]; int n; long all = 0; while ((n = in.read(b)) > 0) { if ((all += n) > most) throw new IOException("too big"); o.write(b, 0, n); } } finally { in.close(); } }
    static String sum(File f) throws IOException { try { final MessageDigest d = MessageDigest.getInstance("SHA-256"); copy(new FileInputStream(f), new OutputStream() { @Override public void write(int b) { d.update((byte) b); } @Override public void write(byte[] b, int a, int n) { d.update(b, a, n); } }, MOST); StringBuilder s = new StringBuilder(); for (byte b : d.digest()) s.append(String.format(Locale.US, "%02x", b & 255)); return s.toString(); } catch (NoSuchAlgorithmException e) { throw new IOException(e.toString()); } }
    /** Android 8 and newer ask once whether this app may install updates. */
    static boolean allowed(Context c) { if (Build.VERSION.SDK_INT < 26) return true; try { return (Boolean) PackageManager.class.getMethod("canRequestPackageInstalls").invoke(c.getPackageManager()); } catch (Exception e) { return true; } }
    static Intent allow(Context c) { return new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + c.getPackageName())); }
    /** Opens the install window of Android. */
    static void install(android.app.Activity a) {
        File f = apk(a); store(a).edit().putBoolean("open", true).commit(); Intent i = new Intent(Intent.ACTION_VIEW).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (Build.VERSION.SDK_INT >= 24) i.setDataAndType(LogProvider.APK, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        else { a.getFilesDir().setExecutable(true, false); f.getParentFile().setExecutable(true, false); f.setReadable(true, false); i.setDataAndType(Uri.fromFile(f), "application/vnd.android.package-archive"); }
        a.startActivity(i);
    }
    /** After an update that was started here, the app comes back by itself. */
    static boolean cameFromHere(Context c) { boolean b = store(c).getBoolean("open", false); store(c).edit().remove("open").remove("new").apply(); apk(c).delete(); return b; }
    // ---- car pictures that the owner added himself. The public version does not have them, so they are kept on the panel
    static File kept(Context c) { return new File(c.getFilesDir(), "cars"); }
    static String keptList(Context c) { JSONArray a = new JSONArray(); String[] l = kept(c).list(); if (l != null) for (String s : l) if (s.matches("[a-z0-9]+\\.js")) a.put(s.substring(0, s.length() - 3)); return a.toString(); }
    static void keep(final Context x, final String ids) { final Context c = x.getApplicationContext(); final String mark = code(c) + " " + ids; if (mark.equals(store(c).getString("kept", ""))) return; new Thread("cars") { @Override public void run() {
        try { kept(c).mkdirs(); for (String n : ids.split(" ")) { if (!n.matches("[a-z0-9]+")) continue; File f = new File(kept(c), n + ".js"), t = new File(kept(c), n + ".part"); InputStream in; try { in = c.getAssets().open("cars/" + n + ".js"); } catch (IOException e) { continue; } OutputStream o = new FileOutputStream(t); try { copy(in, o, MOST); } finally { o.close(); } if (!t.renameTo(f)) t.delete(); } store(c).edit().putString("kept", mark).apply(); } catch (IOException e) { Logs.event(c, "cars", e.toString()); } } }.start(); }
}
