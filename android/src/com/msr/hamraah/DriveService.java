package com.msr.hamraah;
import android.app.*; import android.content.*; import android.location.*; import android.media.*; import android.os.*; import java.io.*; import java.util.*; import org.json.*;
/** Listens to GPS, writes the trip log and plays the speed tones, also while another app is open. It never talks to the car. */
public class DriveService extends Service implements LocationListener {
    interface Watcher { void gps(String json); void feels(String json); }
    static volatile Watcher watcher; static volatile boolean settingsChanged = true; static volatile boolean testTone; static volatile int roadLimit; static volatile long roadLimitAt;
    private final Trip trip = new Trip(); private final Alarm alarm = new Alarm(); private final Still still = new Still(); private boolean wasStill = true; private java.lang.reflect.Method doubt; private boolean noDoubt; private final Handler main = new Handler(Looper.getMainLooper());
    private LocationManager gps; private Location before; private long lastFix, saved, asked; private double accel; private int limit = 60, margin; private boolean sound = true, listening; private String file = ""; private AudioTrack tone; private final Reminders remind = new Reminders(); private long remindAt; private int rPrayer, rBreak, rFog, rLights, rDoors; private String lang = "en";
    static void start(Context c) { Intent i = new Intent(c, DriveService.class); try { if (Build.VERSION.SDK_INT >= 26) Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i); else c.startService(i); } catch (Exception e) { Logs.event(c, "service", "not started: " + (e.getCause() != null ? e.getCause() : e)); } }
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public void onCreate() {
        super.onCreate(); startForeground(1, note()); gps = (LocationManager) getSystemService(LOCATION_SERVICE);
        final Thread.UncaughtExceptionHandler old = Thread.getDefaultUncaughtExceptionHandler(); if (!(old instanceof Catcher)) Thread.setDefaultUncaughtExceptionHandler(new Catcher(getApplicationContext(), old));
        Logs.event(this, "service", "started, DriveSense " + Logs.version(this) + ", panel up " + SystemClock.elapsedRealtime() / 1000 + " s"); Logs.panel(this); Logs.prune(this); recover();
        IntentFilter f = new IntentFilter(); for (String a : new String[]{Intent.ACTION_SCREEN_ON, Intent.ACTION_SCREEN_OFF, Intent.ACTION_POWER_CONNECTED, Intent.ACTION_POWER_DISCONNECTED, Intent.ACTION_SHUTDOWN, Intent.ACTION_TIME_CHANGED, Intent.ACTION_DEVICE_STORAGE_LOW, "com.fyt.boot.ACCON", "com.fyt.boot.ACCOFF", "com.syu.acc.on", "com.microntek.bootcheck", "android.intent.action.ACTION_REQUEST_SHUTDOWN"}) f.addAction(a); registerReceiver(car, f);
        IntentFilter u = new IntentFilter(Intent.ACTION_MEDIA_MOUNTED); u.addAction(Intent.ACTION_MEDIA_EJECT); u.addAction(Intent.ACTION_MEDIA_UNMOUNTED); u.addAction(Intent.ACTION_MEDIA_REMOVED); u.addAction(Intent.ACTION_MEDIA_BAD_REMOVAL); u.addDataScheme("file"); registerReceiver(usb, u); registerReceiver(noisy, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY)); Player.get(this); Signals.get(this); Obd.use(this, Prefs.text(this, "obd"));
        main.post(health); feel();
    }
    @Override public int onStartCommand(Intent i, int f, int id) { startForeground(1, note()); listen(); if (i != null && "dua".equals(i.getAction())) { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(2); Dua.play(this); } if (testTone) { testTone = false; Player.get(this).bump(); chime(); } return START_STICKY; }
    private void listen() {
        if (listening) return; if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
        try { gps.requestLocationUpdates(LocationManager.GPS_PROVIDER, 200, 0, this); listening = true; asked = SystemClock.elapsedRealtime(); Logs.event(this, "gps", "listening, on: " + gps.isProviderEnabled(LocationManager.GPS_PROVIDER)); } catch (RuntimeException e) { Logs.event(this, "gps", e.toString()); }
    }
    private void settings() { Prefs.clock(this); settingsChanged = false; limit = Prefs.num(this, "limit", 60); margin = Prefs.num(this, "margin", 0); sound = Prefs.num(this, "sound", 1) != 0; lang = Prefs.text(this, "voice"); if (lang.isEmpty()) lang = "en"; boolean v = !lang.equals("off"); rPrayer = v ? Prefs.num(this, "sPrayer", 1) : 0; rBreak = v ? Prefs.num(this, "sBreak", 120) : 0; rFog = v ? Prefs.num(this, "sFog", 1) : 0; rLights = v ? Prefs.num(this, "sLights", 1) : 0; rDoors = v ? Prefs.num(this, "sDoors", 1) : 0;
        try { JSONObject o = new JSONObject(Prefs.of(this).getString("plan", "{}")); JSONArray p = o.optJSONArray("p"), n = o.optJSONArray("n"), f = o.optJSONArray("f"); if (p != null) { long[] t = new long[p.length() / 2]; int[] k = new int[t.length]; for (int i = 0; i < t.length; i++) { t[i] = p.getLong(i * 2); k[i] = Math.max(0, Math.min(4, p.getInt(i * 2 + 1))); } remind.name = k; remind.prayer = t; } if (n != null) { long[] t = new long[n.length()]; for (int i = 0; i < t.length; i++) t[i] = n.getLong(i); remind.night = t; } remind.fogFrom = f == null ? 0 : f.getLong(0); remind.fogTo = f == null ? 0 : f.getLong(1); } catch (JSONException e) { Logs.event(this, "reminders", e.toString()); } }
    /** Speaks at most one reminder, also while another app is open. */
    private void remind(double kmh) { long now = SystemClock.elapsedRealtime(); if (now - remindAt < 3000) return; remindAt = now; if (settingsChanged) settings(); Signals s = Signals.get(this); String[] r = remind.next(Clock.now(), trip.on ? Math.max(1, now - trip.begin) : 0, kmh, rPrayer, rBreak, rFog, rLights, rDoors, s.is("lights"), s.door()); if (r != null) { Logs.event(this, "reminder", r[2]); Voice.get(this).say(r[0], r[1], lang); } }
    // the motion sensor of the panel, if it has one: braking shows there a second before GPS
    private final Motion motion = new Motion(); private long motionAt; private double motionV; private String told = ""; private Watcher toldTo; private boolean hasMotion;
    private final android.hardware.SensorEventListener shake = new android.hardware.SensorEventListener() { public void onAccuracyChanged(android.hardware.Sensor s, int a) { } public void onSensorChanged(android.hardware.SensorEvent e) {
        motion.feel(e.values[0], e.values[1], e.values[2], SystemClock.elapsedRealtime()); int k = Prefs.num(DriveService.this, "fBrake", 1); boolean b = motion.brakes(k == 0 ? 1.8 : k == 2 ? .7 : 1.15, motionV > .6); String j = "{\"has\":true,\"ready\":" + motion.ready() + ",\"brake\":" + b + "}"; if (!j.equals(told)) { told = j; Watcher w = watcher; if (w != null) w.feels(j); } } };
    private void feel() { try { android.hardware.SensorManager m = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE); android.hardware.Sensor s = m == null ? null : m.getDefaultSensor(android.hardware.Sensor.TYPE_ACCELEROMETER); if (s != null) hasMotion = m.registerListener(shake, s, 50000, main); String o = Prefs.of(this).getString("motion", ""); if (!o.isEmpty()) { String[] q = o.split(","); motion.ahead = new double[]{Double.parseDouble(q[0]), Double.parseDouble(q[1]), Double.parseDouble(q[2])}; } Logs.event(this, "motion", hasMotion ? "sensor found: " + s.getName() : "this panel has no motion sensor"); } catch (RuntimeException e) { Logs.event(this, "motion", e.toString()); } }
    private void still2(double v, long at) { motionV = v; if (!hasMotion) return; if (motionAt > 0 && at - motionAt >= 900) { boolean was = motion.ready(); motion.gps((v - motionLast) / ((at - motionAt) / 1000.0), motionAt, at); motionAt = at; motionLast = v; if (!was && motion.ready()) { double[] d = motion.ahead; Prefs.of(this).edit().putString("motion", d[0] + "," + d[1] + "," + d[2]).apply(); Logs.event(this, "motion", "knows now which way is ahead"); } } else if (motionAt == 0) { motionAt = at; motionLast = v; } } private double motionLast;
    @Override public void onLocationChanged(Location l) {
        long now = SystemClock.elapsedRealtime(), at = l.getElapsedRealtimeNanos() / 1000000L; if (at <= 0 || at > now) at = now; if (before != null && at <= lastFix) return;
        if (settingsChanged) settings();
        if (LocationManager.GPS_PROVIDER.equals(l.getProvider()) && Clock.fix(l.getTime() + now - at, System.currentTimeMillis())) { Prefs.keepClock(this); Logs.event(this, "clock", "difference to the panel " + Clock.offset / 1000 + " s, " + Clock.mode); }
        if (l.hasAccuracy() && l.getAccuracy() > 60) return;
        long gap = lastFix == 0 ? 0 : at - lastFix; double d = before == null ? 0 : before.distanceTo(l), v = l.hasSpeed() ? l.getSpeed() : gap > 0 ? d / (gap / 1000.0) : 0; if (v > 90) return;
        double raw = v; Signals sg = Signals.get(this); v = still.fix(v, doubt(l), l.getLatitude(), l.getLongitude(), l.getBearing(), l.hasAccuracy() ? l.getAccuracy() : 0, at, Obd.speed >= 0 && now - Obd.speedAt < 2500 ? Obd.speed : -1, sg.is("park") || sg.is("brake"));
        if (still.still != wasStill) { wasStill = still.still; Logs.event(this, "car", (wasStill ? "stands" : "moves") + String.format(Locale.US, ", gps %.1f km/h, accuracy %.0f m", raw * 3.6, l.getAccuracy())); }
        still2(v, at); l.setLatitude(still.lat); l.setLongitude(still.lon); l.setBearing((float) still.bearing); l.setSpeed((float) v); d = before == null ? 0 : before.distanceTo(l);
        double was = before == null ? v : before.getSpeed(); if (gap > 100 && gap < 4000) accel += ((v - was) / (gap / 1000.0) - accel) * .6; else accel = 0;
        int s = trip.fix(v, at, d); if (s == 1) { file = "trip-" + Logs.stamp("yyyyMMdd-HHmmss") + ".csv"; Logs.openTrip(this, file); Logs.event(this, "trip", "start " + file); if (watcher == null && Prefs.num(this, "sDua", 1) != 0) offer(); } else if (s == -1) finish("parked");
        if (trip.on) {
            Bundle x = l.getExtras(); int sat = x == null ? -1 : x.getInt("satellites", -1);
            Logs.row(String.format(Locale.US, "%s,%d,%.1f,%.6f,%.6f,%.0f,%.0f,%.0f,%d,%d,%.2f,%d,%.1f%n", Logs.stamp("yyyy-MM-dd HH:mm:ss.SSS"), at, v * 3.6, l.getLatitude(), l.getLongitude(), l.getAltitude(), l.getBearing(), l.getAccuracy(), gap, now - at, accel, sat, raw * 3.6));
            int feel = trip.feel(accel, v, l.getBearing(), at); if (feel > 0) { Logs.event(this, feel == 1 ? "hard_brake" : feel == 2 ? "hard_start" : "sharp_turn", String.format(Locale.US, "%.1f m/s2 at %.0f km/h", accel, v * 3.6)); }
            if (now - saved > 15000) { saved = now; Prefs.of(this).edit().putString("open_trip", summary()).apply(); Player.get(this).remember(); }
        }
        double kmh = v * 3.6; if (kmh > 5) kmh += margin; int lim = roadLimit > 0 && now - roadLimitAt < 15000 ? roadLimit : limit; if (alarm.fix(kmh, lim, now)) { Logs.event(this, "over_limit", Math.round(kmh) + " km/h, limit " + lim + (lim == roadLimit ? " from the map" : "")); if (sound) { Player.get(this).bump(); chime(); } }
        if (watcher != null && watcher != toldTo) { toldTo = watcher; if (told.length() > 0) watcher.feels(told); } else if (watcher == null) toldTo = null; remind(v * 3.6); before = l; lastFix = at; Watcher w = watcher;
        if (w != null) try { w.gps(new JSONObject().put("v", v).put("b", l.getBearing()).put("lat", l.getLatitude()).put("lon", l.getLongitude()).put("age", now - at).put("clk", Clock.now() - System.currentTimeMillis()).put("acc", l.getAccuracy()).put("tot", Prefs.of(this).getFloat("total_km", 0) + (trip.on ? trip.km : 0)).put("rec", trip.on).put("km", trip.km).put("min", trip.on ? Math.round((at - trip.begin) / 60000.0) : trip.minutes()).put("avg", trip.average()).put("top", trip.top * 3.6).put("hb", trip.brakes).put("hs", trip.starts).put("ht", trip.turns).toString()); } catch (JSONException e) { /* cannot happen with plain numbers */ }
    }
    /** How far the GPS speed may be off, in m/s. Only newer Android tells it. */
    private double doubt(Location l) { if (noDoubt || Build.VERSION.SDK_INT < 26) return 0; try { if (doubt == null) doubt = Location.class.getMethod("getSpeedAccuracyMetersPerSecond"); return Math.min(5, ((Float) doubt.invoke(l)).doubleValue()); } catch (Exception e) { noDoubt = true; return 0; } }
    private String summary() { try { return new JSONObject().put("f", file).put("d", start()).put("km", Math.round(trip.km * 100) / 100.0).put("min", trip.minutes()).put("avg", Math.round(trip.average())).put("top", Math.round(trip.top * 3.6)).put("hb", trip.brakes).put("hs", trip.starts).put("ht", trip.turns).put("day", day()).toString(); } catch (JSONException e) { return "{}"; } }
    private static String local(String f, Date d) { java.text.SimpleDateFormat x = new java.text.SimpleDateFormat(f, Locale.US); x.setTimeZone(Clock.zone); return x.format(d); }
    private String start() { return local("EEE d MMM, h:mm a", new Date(Clock.now() - (SystemClock.elapsedRealtime() - trip.begin))); }
    private String day() { return local("yyyy-MM-dd", new Date(Clock.now() - (SystemClock.elapsedRealtime() - trip.begin))); }
    private void finish(String why) { Logs.closeTrip(); add(trip.km); if (trip.km >= .2) Logs.summary(this, summary()); Logs.event(this, "trip", "end, " + why + " " + summary()); Prefs.of(this).edit().remove("open_trip").apply(); }
    private void add(double km) { SharedPreferences p = Prefs.of(this); p.edit().putFloat("total_km", p.getFloat("total_km", 0) + (float) km).apply(); }
    /** The panel often loses power with the key. The last saved numbers of that trip are kept here. */
    private void recover() { String s = Prefs.of(this).getString("open_trip", null); if (s == null) return; try { add(new JSONObject(s).optDouble("km", 0)); if (new JSONObject(s).optDouble("km", 0) >= .2) Logs.summary(this, s); } catch (JSONException e) { /* not usable */ } Logs.event(this, "trip", "end, power went off " + s); Prefs.of(this).edit().remove("open_trip").apply(); }
    private final BroadcastReceiver car = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) {
        StringBuilder b = new StringBuilder(String.valueOf(i.getAction())); Bundle x = i.getExtras(); if (x != null) try { for (String k : x.keySet()) b.append(' ').append(k).append('=').append(x.get(k)); } catch (RuntimeException e) { b.append(" extras not readable"); }
        Logs.event(c, "panel", b.toString()); String a = String.valueOf(i.getAction()); if (Wake.woke(a, SystemClock.elapsedRealtime())) Starter.open(c, a); if (trip.on && (a.endsWith("SHUTDOWN") || a.endsWith("ACCOFF"))) { trip.on = false; finish("car off"); }
    } };
    private final BroadcastReceiver usb = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { String p = i.getData() == null ? null : i.getData().getPath(); Logs.event(c, "usb", i.getAction() + " " + p); if (Intent.ACTION_MEDIA_MOUNTED.equals(i.getAction())) Player.get(c).search(); else Player.get(c).gone(p); } };
    private final BroadcastReceiver noisy = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { if (Player.get(c).playing()) Player.get(c).key("play"); } };
    private final Runnable health = new Runnable() { @Override public void run() {
        Logs.ActivityManagerInfo m = new Logs.ActivityManagerInfo(DriveService.this); Runtime r = Runtime.getRuntime(); long now = SystemClock.elapsedRealtime();
        Logs.event(DriveService.this, "health", "free_ram_mb=" + m.free + " app_mb=" + ((r.totalMemory() - r.freeMemory()) >> 20) + " cpu_c=" + heat() + " last_gps_s=" + (lastFix == 0 ? -1 : (now - lastFix) / 1000));
        if (trip.on && now - trip.lastMove > Trip.END_MS) { trip.on = false; finish("parked"); }
        if (listening && now - Math.max(lastFix, asked) > 180000) { try { gps.removeUpdates(DriveService.this); } catch (RuntimeException e) { /* ask again below */ } listening = false; } listen();
        if (Prefs.num(DriveService.this, "sDua", 1) != 0) Dua.fetch(DriveService.this, null); Updater.tick(DriveService.this); if (now - lastFix > 20000) remind(0); main.postDelayed(this, 60000);
    } };
    private static String heat() { for (int i = 0; i < 3; i++) try { BufferedReader r = new BufferedReader(new FileReader("/sys/class/thermal/thermal_zone" + i + "/temp")); try { double t = Double.parseDouble(r.readLine().trim()); if (t > 1000) t /= 1000; if (t > 5 && t < 130) return String.valueOf(Math.round(t)); } finally { r.close(); } } catch (Exception e) { /* many panels hide it */ } return "?"; }
    private void chime() {
        try {
            if (tone == null) { int n = 22050; short[] s = new short[(int) (n * .75)]; double[] f = {784, 1046.5}; for (int i = 0; i < s.length; i++) { double t = i / (double) n, a = 0; for (int k = 0; k < 2; k++) { double u = t - k * .22; if (u > 0) a += Math.sin(2 * Math.PI * f[k] * u) * Math.exp(-u * 7) * Math.min(1, u * 120); } s[i] = (short) (a * 11000); }
                tone = new AudioTrack(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build(), new AudioFormat.Builder().setSampleRate(n).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build(), s.length * 2, AudioTrack.MODE_STATIC, AudioManager.AUDIO_SESSION_ID_GENERATE); tone.write(s, 0, s.length); }
            else { tone.stop(); tone.reloadStaticData(); }
            tone.play();
        } catch (RuntimeException e) { Logs.event(this, "sound", e.toString()); tone = null; }
    }
    /** While another app is open, the travel dua is offered as a notification for one minute. */
    private void offer() {
        final NotificationManager m = (NotificationManager) getSystemService(NOTIFICATION_SERVICE); PendingIntent p = PendingIntent.getService(this, 2, new Intent(this, DriveService.class).setAction("dua"), PendingIntent.FLAG_UPDATE_CURRENT); Notification.Builder b = null;
        if (Build.VERSION.SDK_INT >= 26) try { Class<?> ch = Class.forName("android.app.NotificationChannel"); Object o = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance("dua", "Travel dua", 4); ch.getMethod("setSound", android.net.Uri.class, AudioAttributes.class).invoke(o, null, null); NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(m, o); b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "dua"); } catch (Exception e) { b = null; }
        if (b == null) b = new Notification.Builder(this).setPriority(Notification.PRIORITY_HIGH).setVibrate(new long[0]);
        m.notify(2, b.setSmallIcon(R.drawable.note).setContentTitle("Travel dua").setContentText("Tap to hear it").setContentIntent(p).setAutoCancel(true).build()); main.postDelayed(new Runnable() { public void run() { m.cancel(2); } }, 60000);
    }
    private Notification note() {
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), 0); Notification.Builder b = null;
        if (Build.VERSION.SDK_INT >= 26) try { Class<?> ch = Class.forName("android.app.NotificationChannel"); Object o = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance("drive", "Trip recording", 2); NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(getSystemService(NOTIFICATION_SERVICE), o); b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "drive"); } catch (Exception e) { b = null; }
        if (b == null) b = new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.note).setContentTitle("DriveSense is ready").setContentText("Speed, alerts and trip log").setContentIntent(open).setOngoing(true).build();
    }
    @Override public void onProviderEnabled(String p) { Logs.event(this, "gps", "switched on"); }
    @Override public void onProviderDisabled(String p) { Logs.event(this, "gps", "switched off"); }
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onDestroy() { main.removeCallbacksAndMessages(null); try { gps.removeUpdates(this); } catch (RuntimeException e) { /* never listened */ } unregisterReceiver(car); unregisterReceiver(usb); unregisterReceiver(noisy); if (trip.on) { trip.on = false; finish("service stopped"); } if (tone != null) tone.release(); Voice.get(this).close(); Logs.event(this, "service", "stopped"); super.onDestroy(); }
    static final class Catcher implements Thread.UncaughtExceptionHandler { private final Context c; private final Thread.UncaughtExceptionHandler old; Catcher(Context c, Thread.UncaughtExceptionHandler old) { this.c = c; this.old = old; } @Override public void uncaughtException(Thread t, Throwable e) { try { Logs.crash(c, e); } catch (Throwable x) { /* nothing more to do */ } if (old != null) old.uncaughtException(t, e); } }
}
