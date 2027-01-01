package com.msr.hamraah;
import android.content.*; import android.content.pm.*; import android.hardware.*; import android.os.*; import java.io.*; import java.text.SimpleDateFormat; import java.util.*; import java.util.zip.*; import org.json.*;
/** Writes everything to Download/DriveSense on the panel. Nothing is sent anywhere. */
final class Logs {
    static final String ZIP = "DriveSense-logs.zip";
    private static final long KEEP_MS = 90L * 86400000L, KEEP_BYTES = 300L << 20;
    private static Handler io; private static FileOutputStream trip; private static long synced; private static File root;
    private static synchronized Handler io() { if (io == null) { HandlerThread t = new HandlerThread("logs"); t.start(); io = new Handler(t.getLooper()); } return io; }
    static String stamp(String f) { SimpleDateFormat d = new SimpleDateFormat(f, Locale.US); d.setTimeZone(Clock.zone); return d.format(new Date(Clock.now())); }
    static synchronized File dir(Context c) {
        if (root != null && root.canWrite()) return root;
        File d = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), f = new File(d, "DriveSense"), old = new File(d, "HamRaah");
        if (old.isDirectory() && !f.exists() && old.renameTo(f)) new File(f, "HamRaah-logs.zip").delete(); // logs from before the new name
        if (!((f.isDirectory() || f.mkdirs()) && writable(f))) { f = c.getExternalFilesDir("logs"); if (f == null || !(f.isDirectory() || f.mkdirs())) f = c.getFilesDir(); return f; }
        root = f; return f;
    }
    private static boolean writable(File d) { File t = new File(d, ".test"); try { new FileOutputStream(t).close(); t.delete(); return true; } catch (IOException e) { return false; } }
    private static void append(File f, String s) { try { FileOutputStream o = new FileOutputStream(f, true); try { o.write(s.getBytes("UTF-8")); } finally { o.close(); } } catch (IOException e) { android.util.Log.w("DriveSense", "log", e); } }
    private static String line(String kind, String text) { return stamp("yyyy-MM-dd HH:mm:ss.SSS") + "\t" + kind + "\t" + String.valueOf(text).replace('\n', ' ').replace('\t', ' ') + "\n"; }
    static void event(Context c, String kind, String text) { final Context a = c.getApplicationContext(); final String l = line(kind, text); io().post(new Runnable() { public void run() { append(new File(dir(a), "events-" + stamp("yyyyMMdd") + ".log"), l); } }); }
    static void crash(Context c, Throwable e) { StringWriter w = new StringWriter(); e.printStackTrace(new PrintWriter(w)); append(new File(dir(c), "events-" + stamp("yyyyMMdd") + ".log"), line("CRASH", w.toString())); }
    // ---- trips
    static void openTrip(final Context c, final String name) { io().post(new Runnable() { public void run() { closeNow(); try { File f = new File(dir(c), name); boolean fresh = !f.exists(); trip = new FileOutputStream(f, true); if (fresh) trip.write("time,uptime_ms,kmh,lat,lon,alt_m,bearing,accuracy_m,gps_gap_ms,gps_delay_ms,accel_ms2,satellites,raw_kmh\n".getBytes("UTF-8")); } catch (IOException e) { trip = null; } } }); }
    static void row(final String s) { io().post(new Runnable() { public void run() { if (trip == null) return; try { trip.write(s.getBytes("UTF-8")); long n = SystemClock.elapsedRealtime(); if (n - synced > 10000) { trip.getFD().sync(); synced = n; } } catch (IOException e) { closeNow(); } } }); }
    static void closeTrip() { io().post(new Runnable() { public void run() { closeNow(); } }); }
    private static void closeNow() { if (trip != null) try { trip.getFD().sync(); trip.close(); } catch (IOException e) { /* already gone */ } trip = null; }
    static void summary(final Context c, final String json) { io().post(new Runnable() { public void run() { append(new File(dir(c), "trips.jsonl"), json + "\n"); } }); }
    static String trips(Context c) {
        LinkedList<String> l = new LinkedList<String>(); try { BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(new File(dir(c), "trips.jsonl")), "UTF-8")); try { String s; while ((s = r.readLine()) != null) { try { new JSONObject(s); } catch (JSONException e) { continue; } l.addFirst(s); if (l.size() > 60) l.removeLast(); } } finally { r.close(); } } catch (IOException e) { /* no trips yet */ }
        StringBuilder b = new StringBuilder("["); for (String s : l) b.append(b.length() > 1 ? "," : "").append(s); return b.append("]").toString();
    }
    private static boolean ours(String n) { return n.matches("trip-.*\\.csv|obd-.*\\.csv|events-.*\\.log|trips\\.jsonl|panel\\.txt|DriveSense-logs\\.zip"); }
    static void wipe(final Context c) { io().post(new Runnable() { public void run() { closeNow(); File[] l = dir(c).listFiles(); if (l != null) for (File f : l) if (ours(f.getName())) f.delete(); } }); }
    static void prune(final Context c) { io().post(new Runnable() { public void run() {
        File[] l = dir(c).listFiles(); if (l == null) return; Arrays.sort(l, new Comparator<File>() { public int compare(File a, File b) { return Long.compare(b.lastModified(), a.lastModified()); } });
        long sum = 0, now = System.currentTimeMillis(); for (File f : l) { String n = f.getName(); if (!n.matches("trip-.*\\.csv|obd-.*\\.csv|events-.*\\.log")) continue; sum += f.length(); if (sum > KEEP_BYTES || now - f.lastModified() > KEEP_MS && now > 1700000000000L) f.delete(); }
    } }); }
    /** Makes one ZIP. Without places, the position columns are left out. */
    static void zip(final Context c, final boolean places, final Runnable done, final Runnable failed) { io().post(new Runnable() { public void run() {
        File d = dir(c), out = new File(d, ZIP), tmp = new File(d, ZIP + ".part"); boolean ok = false;
        try {
            ZipOutputStream z = new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(tmp)));
            try { File[] l = d.listFiles(); if (l != null) for (File f : l) { String n = f.getName(); if (!ours(n) || n.equals(ZIP)) continue; z.putNextEntry(new ZipEntry(n)); if (places || !n.startsWith("trip-")) copy(f, z); else strip(f, z); z.closeEntry(); } z.putNextEntry(new ZipEntry("about.txt")); z.write(("DriveSense logs, " + stamp("yyyy-MM-dd HH:mm") + "\nplaces included: " + places + "\n").getBytes("UTF-8")); z.closeEntry(); } finally { z.close(); }
            out.delete(); ok = tmp.renameTo(out);
        } catch (IOException e) { append(new File(d, "events-" + stamp("yyyyMMdd") + ".log"), line("zip", e.toString())); }
        new Handler(Looper.getMainLooper()).post(ok ? done : failed);
    } }); }
    private static void copy(File f, OutputStream o) throws IOException { InputStream i = new FileInputStream(f); try { byte[] b = new byte[16384]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); } finally { i.close(); } }
    static String stripRow(String s) { String[] p = s.split(",", -1); StringBuilder b = new StringBuilder(); for (int i = 0; i < p.length; i++) { if (i >= 3 && i <= 6) continue; if (b.length() > 0) b.append(','); b.append(p[i]); } return b.toString(); }
    private static void strip(File f, OutputStream o) throws IOException { BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(f), "UTF-8")); try { String s; while ((s = r.readLine()) != null) o.write((stripRow(s) + "\n").getBytes("UTF-8")); } finally { r.close(); } }
    /** The way of one trip as "lat,lon,lat,lon", at most 600 places. */
    static String way(Context c, String name) {
        if (!name.matches("trip-[0-9-]+\\.csv")) return "[]"; ArrayList<String> l = new ArrayList<String>(); try { BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(new File(dir(c), name)), "UTF-8")); try { String s; r.readLine(); while ((s = r.readLine()) != null) { String[] p = s.split(",", 7); if (p.length > 5 && p[3].matches("-?[0-9.]+") && p[4].matches("-?[0-9.]+") && p[2].matches("[0-9.]+")) l.add(p[3] + "," + p[4] + "," + p[2]); } } finally { r.close(); } } catch (IOException e) { return "[]"; }
        StringBuilder b = new StringBuilder("["); int k = Math.max(1, l.size() / 600); for (int i = 0; i < l.size(); i += k) b.append(b.length() > 1 ? "," : "").append(l.get(i)); return b.append("]").toString();
    }
    // ---- saved roads
    private static File road(Context c, String k) { File d = new File(c.getFilesDir(), "roads"); d.mkdirs(); return new File(d, k.replaceAll("[^0-9_-]", "") + ".gz"); }
    static void saveRoad(Context c, String k, String t) { File f = road(c, k), p = new File(f.getPath() + ".part"); try { OutputStream o = new GZIPOutputStream(new FileOutputStream(p)); try { o.write(t.getBytes("UTF-8")); } finally { o.close(); } if (!p.renameTo(f)) p.delete(); } catch (IOException e) { p.delete(); } }
    static String loadRoad(Context c, String k) { File f = road(c, k); if (!f.exists()) return ""; try { InputStream i = new GZIPInputStream(new FileInputStream(f)); try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); return o.toString("UTF-8"); } finally { i.close(); } } catch (IOException e) { f.delete(); return ""; } }
    static int roads(Context c) { String[] l = new File(c.getFilesDir(), "roads").list(); return l == null ? 0 : l.length; }
    // ---- what kind of panel is this
    static void panel(final Context c) { io().post(new Runnable() { public void run() {
        StringBuilder b = new StringBuilder("DriveSense " + version(c) + "\nwritten " + stamp("yyyy-MM-dd HH:mm") + "\n\n"); ActivityManagerInfo m = new ActivityManagerInfo(c); android.util.DisplayMetrics dm = c.getResources().getDisplayMetrics();
        b.append("maker ").append(Build.MANUFACTURER).append("\nbrand ").append(Build.BRAND).append("\nmodel ").append(Build.MODEL).append("\ndevice ").append(Build.DEVICE).append("\nboard ").append(Build.BOARD).append("\nhardware ").append(Build.HARDWARE).append("\nbuild ").append(Build.DISPLAY).append("\nandroid ").append(Build.VERSION.RELEASE).append(" (").append(Build.VERSION.SDK_INT).append(")\ncpu ").append(Arrays.toString(Build.SUPPORTED_ABIS)).append(", cores ").append(Runtime.getRuntime().availableProcessors()).append("\nram ").append(m.total).append(" MB, free ").append(m.free).append(" MB\nscreen ").append(dm.widthPixels).append("x").append(dm.heightPixels).append(" density ").append(dm.densityDpi).append("\n\nSensors\n");
        SensorManager sm = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE); if (sm != null) for (Sensor s : sm.getSensorList(Sensor.TYPE_ALL)) b.append(s.getName()).append("\n");
        b.append("\nBuilt-in apps of the maker\n"); try { for (PackageInfo p : c.getPackageManager().getInstalledPackages(0)) if ((p.applicationInfo.flags & ApplicationInfo.FLAG_SYSTEM) != 0 && !p.packageName.startsWith("com.android.") && !p.packageName.startsWith("com.google.") || p.packageName.contains("webview")) b.append(p.packageName).append(" ").append(p.versionName).append("\n"); } catch (RuntimeException e) { b.append("list not available\n"); }
        File f = new File(dir(c), "panel.txt"); f.delete(); append(f, b.toString());
    } }); }
    static String version(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "?"; } }
    static final class ActivityManagerInfo { final long total, free; ActivityManagerInfo(Context c) { android.app.ActivityManager.MemoryInfo i = new android.app.ActivityManager.MemoryInfo(); ((android.app.ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(i); total = i.totalMem >> 20; free = i.availMem >> 20; } }
}
