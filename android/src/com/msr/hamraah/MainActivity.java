package com.msr.hamraah;
import android.Manifest; import android.app.Activity; import android.content.*; import android.content.pm.*; import android.graphics.*; import android.graphics.drawable.Drawable; import android.location.LocationManager; import android.media.*; import android.media.session.*; import android.net.Uri; import android.os.*; import android.provider.Settings; import android.util.Base64; import android.view.*; import android.webkit.*; import java.io.*; import java.util.*; import org.json.*;
public class MainActivity extends Activity implements DriveService.Watcher, Player.Screen, Signals.Watcher, Obd.Watcher, Dua.Watcher, Keys.Watcher {
    private WebView web; private RearCamera rear; private Voice voice; private boolean testing; private boolean ready, front; private final Handler main = new Handler(Looper.getMainLooper()); private String songSent = "", artOf = "", art = ""; private volatile MediaController player;
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try { web = new WebView(this); } catch (RuntimeException e) { Logs.event(this, "web", "no WebView: " + e); android.widget.TextView t = new android.widget.TextView(this); t.setText("DriveSense needs Android System WebView.\nPlease install or switch it on, then open DriveSense again."); t.setTextSize(24); t.setTextColor(0xffffffff); t.setBackgroundColor(0xff0b0b14); t.setGravity(android.view.Gravity.CENTER); setContentView(t); return; }
 web.setBackgroundColor(0xff0b0b14); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setTextZoom(100); s.setDomStorageEnabled(true); s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() { @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return true; } });
        web.setWebChromeClient(new WebChromeClient() { @Override public boolean onConsoleMessage(ConsoleMessage m) { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Logs.event(MainActivity.this, "web", m.message()); return true; } });
        web.addJavascriptInterface(new Bridge(), "App"); android.widget.FrameLayout f = new android.widget.FrameLayout(this); f.addView(web); rear = new RearCamera(this); f.addView(rear); voice = Voice.get(this); setContentView(f); web.loadUrl("file:///android_asset/index.html");
        permissions();
    }
    private void permissions() {
        if (Build.VERSION.SDK_INT >= 23) { ArrayList<String> p = new ArrayList<String>(); for (String x : new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.READ_EXTERNAL_STORAGE, Manifest.permission.WRITE_EXTERNAL_STORAGE}) if (checkSelfPermission(x) != PackageManager.PERMISSION_GRANTED) p.add(x); if (!p.isEmpty()) requestPermissions(p.toArray(new String[0]), 1); }
    }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) { DriveService.start(this); Player.get(this).search(); js("HR.checked()"); boolean asked = p.length > 0; if (asked && c == 1) for (int i = 0; i < r.length; i++) if (r[i] != PackageManager.PERMISSION_GRANTED && Build.VERSION.SDK_INT >= 23 && !shouldShowRequestPermissionRationale(p[i]) && again) { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (RuntimeException e) { toast("Allow it in Android settings, Apps, DriveSense."); } break; } again = false; for (int i = 0; i < r.length; i++) if (p[i].equals(Manifest.permission.ACCESS_FINE_LOCATION) && r[i] != PackageManager.PERMISSION_GRANTED) toast("Without location, DriveSense cannot show your speed."); }
    @Override protected void onResume() { super.onResume(); if (web == null) return; js("HR.checked()"); front = true; full(); web.onResume(); DriveService.watcher = this; Player.screen = this; Signals.watcher = this; Obd.watcher = this; Dua.watcher = this; Keys.watcher = this; DriveService.start(this); main.post(song); }
    @Override protected void onPause() { if (web == null) { super.onPause(); return; } front = false; DriveService.watcher = null; Player.screen = null; Signals.watcher = null; Obd.watcher = null; Dua.watcher = null; Keys.watcher = null; Keys.learn = false; Signals.get(this).calib("", "quit", null); rear.hide("app left"); Player.get(this).remember(); main.removeCallbacks(song); web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { if (web == null) { super.onDestroy(); return; } main.removeCallbacksAndMessages(null); web.destroy(); super.onDestroy(); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) full(); }
    private void full() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE); }
    @Override public void onBackPressed() { if (web == null) { finish(); return; } if (rear.showing()) { rear.hide("closed by hand"); return; } web.evaluateJavascript("window.HR?HR.back():false", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } }); }
    @Override public void onTrimMemory(int l) { super.onTrimMemory(l); if (l >= TRIM_MEMORY_RUNNING_LOW && l < TRIM_MEMORY_UI_HIDDEN) Logs.event(this, "memory", "Android is short of memory, level " + l); }
    private void js(final String s) { main.post(new Runnable() { public void run() { if (ready) web.evaluateJavascript(s, null); } }); }
    private void toast(String t) { js("HR.toast(" + JSONObject.quote(t) + ")"); }
    @Override public void feels(String json) { if (front) js("HR.feels(" + json + ")"); }
    @Override public void gps(String json) { if (front) js("HR.gps(" + json + ")"); }
    @Override public void songs(int n, boolean searching) { js("HR.songs(" + n + "," + searching + ")"); }
    private void show(JSONObject o) throws JSONException { Object pos = o.remove("pos"); String s = o.toString(); long n = SystemClock.elapsedRealtime(); if (ready && (!s.equals(songSent) || n - songTime > 8000)) { songSent = s; songTime = n; js("HR.media(" + o.put("pos", pos) + ")"); } }
    private long songTime; private boolean again;
    private void media(String k) {
        soon(); if (Player.get(MainActivity.this).own || player == null && !Player.get(MainActivity.this).list().startsWith("{\"songs\":[]")) { Player.get(MainActivity.this).key(k); return; }
            MediaController c = player; if (c != null) { MediaController.TransportControls t = c.getTransportControls(); PlaybackState p = c.getPlaybackState(); if (k.equals("next")) t.skipToNext(); else if (k.equals("prev")) t.skipToPrevious(); else if (p != null && p.getState() == PlaybackState.STATE_PLAYING) t.pause(); else t.play(); return; }
            int code = k.equals("next") ? KeyEvent.KEYCODE_MEDIA_NEXT : k.equals("prev") ? KeyEvent.KEYCODE_MEDIA_PREVIOUS : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE; AudioManager a = (AudioManager) getSystemService(AUDIO_SERVICE); a.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code)); a.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
    }
    // ---- steering wheel
    @Override public void key(String id, String name, String a, boolean learn) { js("HR.key(" + JSONObject.quote(id) + "," + JSONObject.quote(name) + "," + JSONObject.quote(a) + "," + learn + ")"); }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int c = e.getKeyCode(); if (web == null || Keys.system(c)) return super.dispatchKeyEvent(e); String id = "k:" + c, usual = Keys.standard(c); if (!Keys.learn && usual.isEmpty() && Keys.chosen(this, id) == null) return super.dispatchKeyEvent(e);
        // another app plays and we cannot steer it from here: Android passes the button on to it
        if (!Keys.learn && !usual.isEmpty() && Keys.chosen(this, id) == null && !Player.get(this).own && player == null && ((AudioManager) getSystemService(AUDIO_SERVICE)).isMusicActive()) return super.dispatchKeyEvent(e);
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) { String a = Keys.press(this, id, KeyEvent.keyCodeToString(c).replace("KEYCODE_", "").replace('_', ' ').toLowerCase(Locale.US), usual); if (!a.isEmpty() && !a.equals("same")) act(a); } return true;
    }
    private void act(String a) { if (a.equals("next") || a.equals("prev") || a.equals("play")) media(a); else if (!a.equals("none")) key("", "", a, false); }
    @Override public void dua(String s) { js("HR.dua('" + s + "')"); }
    @Override public void obd(String j) { if (front) js("HR.obd(" + j + ")"); }
    @Override public void signals(final String j) { js("HR.signals(" + j + ")"); main.post(new Runnable() { public void run() { reverse(); } }); }
    /** Opens the camera only when you have switched it on in the settings and reverse is known. */
    private void reverse() { boolean r = Signals.get(this).is("reverse"); int id = Prefs.num(this, "cam", -1); if (r && front && id >= 0 && !rear.showing()) camera(id, "Check around you. Lines are only a guide", false); else if (!r && rear.showing() && !testing) rear.hide("out of reverse"); }
    private void camera(final int id, String text, final boolean test) {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) { requestPermissions(new String[]{Manifest.permission.CAMERA}, 2); return; }
        testing = test; Logs.event(this, "camera", "open " + id + " of " + RearCamera.count()); rear.show(id, Prefs.num(this, "mirror", 0) == 1, text, new RearCamera.Done() { public void closed(String why) { testing = false; Logs.event(MainActivity.this, "camera", why); js("HR.camera(" + id + "," + JSONObject.quote(why) + "," + test + ")"); } });
    }
    // ---- music
    private boolean access() { String s = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners"); return s != null && s.contains(getPackageName() + "/"); }
    private final Runnable song = new Runnable() { @Override public void run() {
        try {
            Player mine = Player.get(MainActivity.this); JSONObject o = new JSONObject(); boolean a = access(); MediaController best = null;
            if (a) for (MediaController c : ((MediaSessionManager) getSystemService(MEDIA_SESSION_SERVICE)).getActiveSessions(new ComponentName(MainActivity.this, MediaAccess.class))) { if (getPackageName().equals(c.getPackageName())) continue; if (best == null) best = c; PlaybackState p = c.getPlaybackState(); if (p != null && p.getState() == PlaybackState.STATE_PLAYING) { best = c; break; } }
            PlaybackState bp = best == null ? null : best.getPlaybackState(); if (mine.playing()) mine.own = true; else if (bp != null && bp.getState() == PlaybackState.STATE_PLAYING) mine.own = false; if (mine.own) { player = null; show(mine.now()); if (front) main.postDelayed(this, 700); return; }
            player = best; MediaMetadata m = best == null ? null : best.getMetadata();
            if (m != null) { String t = m.getString(MediaMetadata.METADATA_KEY_TITLE); if (t == null) t = m.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE); PlaybackState p = best.getPlaybackState(); String who = m.getString(MediaMetadata.METADATA_KEY_ARTIST); o.put("title", t).put("artist", who).put("playing", p != null && p.getState() == PlaybackState.STATE_PLAYING);
                Bitmap i = m.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART); if (i == null) i = m.getBitmap(MediaMetadata.METADATA_KEY_ART); String k = t + "|" + who + "|" + (i != null); if (!k.equals(artOf)) { artOf = k; art = i == null ? "" : base64(Bitmap.createScaledBitmap(i, 150, 150, true), false); } o.put("art", art); }
            show(o);
        } catch (JSONException e) { /* plain values only */ } catch (RuntimeException e) { player = null; }
        if (front) main.postDelayed(this, 1500);
    } };
    /** Shows a change right away instead of at the next look. */
    private void soon() { main.postDelayed(new Runnable() { public void run() { if (front) { main.removeCallbacks(song); song.run(); } } }, 120); }
    private static String base64(Bitmap b, boolean png) { ByteArrayOutputStream o = new ByteArrayOutputStream(); b.compress(png ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG, 85, o); return Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP); }
    // ---- photo of the car
    private File photo() { return new File(getFilesDir(), "my-car.png"); }
    private void usePhoto(InputStream in) {
        Bitmap b = null; try { b = BitmapFactory.decodeStream(in); } catch (OutOfMemoryError e) { /* too large, told below */ } finally { try { in.close(); } catch (IOException e) { /* read already */ } }
        if (b == null) { toast("This picture cannot be opened. Try a smaller PNG."); return; } int w = b.getWidth(), h = b.getHeight();
        if (Color.alpha(b.getPixel(0, 0)) > 20 && Color.alpha(b.getPixel(w - 1, 0)) > 20) { toast("This photo still has its background. It needs a cut-out PNG."); return; }
        float k = Math.min(1f, 800f / Math.max(w, h)); if (k < 1) b = Bitmap.createScaledBitmap(b, Math.round(w * k), Math.round(h * k), true);
        try { FileOutputStream o = new FileOutputStream(photo()); try { b.compress(Bitmap.CompressFormat.PNG, 100, o); } finally { o.close(); } } catch (IOException e) { toast("The picture could not be saved."); return; }
        js("HR.photo('" + base64(b, true) + "')"); toast("Your car is on the road themes now.");
    }
    @Override protected void onActivityResult(int q, int r, Intent d) { super.onActivityResult(q, r, d); if (q == 7 && r == RESULT_OK && d != null && d.getData() != null) try { usePhoto(getContentResolver().openInputStream(d.getData())); } catch (IOException e) { toast("This picture cannot be opened."); } catch (SecurityException e) { toast("This picture cannot be opened."); } }
    private void settings(String action, String help) { try { startActivity(new Intent(action)); } catch (ActivityNotFoundException e) { toast(help); } }
    private List<ResolveInfo> launchers() { return getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0); }
    private static String id(ResolveInfo r) { return new ComponentName(r.activityInfo.packageName, r.activityInfo.name).flattenToString(); }
    /** Everything the screen may ask for. */
    final class Bridge {
        @JavascriptInterface public String prefs() { return Prefs.json(MainActivity.this); }
        @JavascriptInterface public void savePrefs(String j) { try { new JSONObject(j); } catch (JSONException e) { return; } Prefs.of(MainActivity.this).edit().putString("ui", j).apply(); Prefs.clock(MainActivity.this); DriveService.settingsChanged = true; }
        @JavascriptInterface public String signals() { return Signals.get(MainActivity.this).json(); }
        @JavascriptInterface public void calib(final String n, final String what) { main.post(new Runnable() { public void run() { Signals.get(MainActivity.this).calib(n, what, new Signals.Result() { public void say(String j) { js("HR.cal(" + j + ")"); } }); } }); }
        /** Opens Google's own app at this place. */
        @JavascriptInterface public boolean googleView(String kind, double la, double lo) {
            String at = String.format(java.util.Locale.US, "%.6f,%.6f", la, lo), u = kind.equals("street") ? "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" + at : kind.equals("city") ? "https://earth.google.com/web/@" + at + ",0a,600d,35y,0h,60t,0r" : "https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&zoom=18&center=" + at;
            String[] apps = kind.equals("city") ? new String[]{"com.google.earth", null} : new String[]{"com.google.android.apps.maps", null}; for (String a : apps) try { Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (a != null) i.setPackage(a); startActivity(i); Logs.event(MainActivity.this, "google", kind); return true; } catch (RuntimeException e) { /* try the next one */ } return false; }
        @JavascriptInterface public void swapLamps() { main.post(new Runnable() { public void run() { Signals.get(MainActivity.this).swap("left", "right"); } }); }
        @JavascriptInterface public void forget(final String n) { main.post(new Runnable() { public void run() { Signals.get(MainActivity.this).forget(n); } }); }
        @JavascriptInterface public String paired() { return Obd.paired(); }
        @JavascriptInterface public void useObd(String mac) { Obd.use(MainActivity.this, mac); }
        @JavascriptInterface public int cameras() { return RearCamera.count(); }
        @JavascriptInterface public void testCamera(final int id) { main.post(new Runnable() { public void run() { camera(id, "Test of camera " + (id + 1), true); } }); }
        @JavascriptInterface public void say(final String en, final String ur, final String l) { main.post(new Runnable() { public void run() { voice.say(en, ur, l); } }); }
        @JavascriptInterface public void learnKeys(boolean on) { Keys.learn = on; if (on) Signals.get(MainActivity.this).findKeys(); }
        @JavascriptInterface public void dua() { Dua.play(MainActivity.this); }
        @JavascriptInterface public void duaStop() { Dua.stop(MainActivity.this); }
        @JavascriptInterface public String duaHave() { return Dua.have(MainActivity.this); }
        @JavascriptInterface public void plan(String j) { Prefs.of(MainActivity.this).edit().putString("plan", j).apply(); DriveService.settingsChanged = true; }
        @JavascriptInterface public void roadLimit(int n) { DriveService.roadLimit = n; DriveService.roadLimitAt = SystemClock.elapsedRealtime(); }
        @JavascriptInterface public void saveRoad(String k, String t) { Logs.saveRoad(MainActivity.this, k, t); }
        @JavascriptInterface public String loadRoad(String k) { return Logs.loadRoad(MainActivity.this, k); }
        @JavascriptInterface public int roads() { return Logs.roads(MainActivity.this); }
        @JavascriptInterface public String way(String f) { return Logs.way(MainActivity.this, f); }
        @JavascriptInterface public boolean dial(String n) { if (!n.matches("[+0-9 -]{3,20}")) return false; try { startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + n.replaceAll("[ -]", "")))); return true; } catch (RuntimeException e) { return false; } }
        @JavascriptInterface public String check() {
            boolean m = Build.VERSION.SDK_INT >= 23; Logs.ActivityManagerInfo i = new Logs.ActivityManagerInfo(MainActivity.this); LocationManager l = (LocationManager) getSystemService(LOCATION_SERVICE); boolean on; try { on = l.isProviderEnabled(LocationManager.GPS_PROVIDER); } catch (RuntimeException e) { on = false; } String w = ""; try { java.util.regex.Matcher x = java.util.regex.Pattern.compile("Chrome/(\\d+)").matcher(WebSettings.getDefaultUserAgent(MainActivity.this)); if (x.find()) w = x.group(1); } catch (RuntimeException e) { /* not known */ }
            try { return new JSONObject().put("loc", !m || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED).put("store", !m || checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED || checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED).put("gps", on).put("web", w).put("model", Build.MODEL).put("android", Build.VERSION.RELEASE).put("ram", i.total).put("free", i.free).toString(); } catch (JSONException e) { return "{}"; }
        }
        @JavascriptInterface public void askPermissions() { main.post(new Runnable() { public void run() { again = true; permissions(); } }); }
        @JavascriptInterface public void gpsSettings() { settings(Settings.ACTION_LOCATION_SOURCE_SETTINGS, "Turn on Location in the settings of your panel."); }
        @JavascriptInterface public void tone() { DriveService.testTone = true; DriveService.start(MainActivity.this); }
        @JavascriptInterface public String update() { return Updater.json(MainActivity.this); }
        @JavascriptInterface public void updateCheck() { Updater.check(MainActivity.this); }
        @JavascriptInterface public String updateInstall() { if (!Updater.apk(MainActivity.this).exists()) return "none"; try { if (!Updater.allowed(MainActivity.this)) { startActivity(Updater.allow(MainActivity.this)); return "allow"; } Updater.install(MainActivity.this); return "ok"; } catch (RuntimeException e) { Logs.event(MainActivity.this, "update", "not opened: " + e); return "none"; } }
        @JavascriptInterface public String keptCars() { return Updater.keptList(MainActivity.this); }
        @JavascriptInterface public String keptDir() { return Uri.fromFile(Updater.kept(MainActivity.this)).toString() + "/"; }
        @JavascriptInterface public void keepCars(String ids) { Updater.keep(MainActivity.this, ids); }
        @JavascriptInterface public String version() { return Logs.version(MainActivity.this); }
        @JavascriptInterface public void log(String k, String t) { Logs.event(MainActivity.this, k, t == null ? "" : t.length() > 1500 ? t.substring(0, 1500) : t); }
        @JavascriptInterface public String trips() { return Logs.trips(MainActivity.this); }
        @JavascriptInterface public void wipe() { Logs.wipe(MainActivity.this); }
        @JavascriptInterface public void ready() { main.post(new Runnable() { public void run() {
            ready = true; songSent = ""; File f = photo(); if (f.exists()) { Bitmap b = BitmapFactory.decodeFile(f.getPath()); if (b != null) js("HR.photo('" + base64(b, true) + "')"); }
            LocationManager l = (LocationManager) getSystemService(LOCATION_SERVICE); if (!l.isProviderEnabled(LocationManager.GPS_PROVIDER)) toast("GPS is off. Turn on Location in the panel settings.");
        } }); }
        @JavascriptInterface public String apps() { JSONArray a = new JSONArray(); List<ResolveInfo> l = launchers(); final PackageManager p = getPackageManager(); Collections.sort(l, new ResolveInfo.DisplayNameComparator(p)); try { for (ResolveInfo r : l) if (!r.activityInfo.packageName.equals(getPackageName())) a.put(new JSONObject().put("n", String.valueOf(r.loadLabel(p))).put("p", id(r))); } catch (JSONException e) { /* names only */ } return a.toString(); }
        @JavascriptInterface public String icon(String id) { try { Drawable d = getPackageManager().getActivityIcon(ComponentName.unflattenFromString(id)); Bitmap b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888); d.setBounds(0, 0, 96, 96); d.draw(new Canvas(b)); return base64(b, true); } catch (Exception e) { return ""; } }
        @JavascriptInterface public boolean launch(String id) { try { ComponentName c = ComponentName.unflattenFromString(id); if (c == null) return false; startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setComponent(c).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)); return true; } catch (RuntimeException e) { return false; } }
        /** Finds the app that fits a button, by name. An empty answer opens the list to choose from. */
        @JavascriptInterface public String guess(String k) {
            String[] w = k.equals("map") ? new String[]{"^maps$", "waze", "navigation", "map"} : k.equals("music") ? new String[]{"bt music", "bluetooth music", "spotify", "yt music|youtube music", "music"} : k.equals("phone") ? new String[]{"^phone$", "bt phone|bluetooth phone", "^bluetooth$", "dial"} : new String[]{"^radio$", "radio", "^fm"};
            List<ResolveInfo> l = launchers(); PackageManager p = getPackageManager(); for (String x : w) for (ResolveInfo r : l) if (java.util.regex.Pattern.compile(x, java.util.regex.Pattern.CASE_INSENSITIVE).matcher(String.valueOf(r.loadLabel(p))).find()) return id(r); return "";
        }
        @JavascriptInterface public String songs() { return Player.get(MainActivity.this).list(); }
        @JavascriptInterface public void playSong(String p, String from) { Player.get(MainActivity.this).play(p, from); soon(); }
        @JavascriptInterface public void shuffle(boolean on) { Player.get(MainActivity.this).shuffle(on); }
        @JavascriptInterface public void seek(final int ms) { main.post(new Runnable() { public void run() { MediaController c = player; if (Player.get(MainActivity.this).own || c == null) Player.get(MainActivity.this).seek(ms); else try { c.getTransportControls().seekTo(ms); } catch (RuntimeException e) { /* that app is gone */ } songTime = 0; soon(); } }); }
        @JavascriptInterface public void findSongs() { Player.get(MainActivity.this).search(); }
        @JavascriptInterface public void media(String k) { MainActivity.this.media(k); }
        @JavascriptInterface public String starts() { return "{\"home\":" + Starter.home(MainActivity.this) + ",\"ok\":" + Starter.allowed(MainActivity.this) + "}"; }
        @JavascriptInterface public void allowStart() { try { startActivity(new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION", Uri.parse("package:" + getPackageName()))); } catch (RuntimeException e) { settings("android.settings.action.MANAGE_OVERLAY_PERMISSION", "This panel has no page for it. Use Set as home instead."); } }
        @JavascriptInterface public void dateSettings() { settings(Settings.ACTION_DATE_SETTINGS, "This panel has no page for date and time."); }
        /** Our own clock: gps, panel or hand with the time in ms. Gives back the difference to the panel. */
        @JavascriptInterface public double setClock(String how, double utc) { if (!how.equals("")) { Clock.set(how, (long) utc, System.currentTimeMillis()); Prefs.keepClock(MainActivity.this); Logs.event(MainActivity.this, "clock", "set to " + how); } else Prefs.clock(MainActivity.this); return Clock.now() - System.currentTimeMillis(); }
        @JavascriptInterface public void home() { settings(Settings.ACTION_HOME_SETTINGS, "Press the Home button and choose DriveSense, then Always."); }
        @JavascriptInterface public void access() { settings("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS", "This panel has no page for it. The music buttons still work."); }
        @JavascriptInterface public void pickPhoto() {
            File f = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "my-car.png"); if (f.canRead()) try { usePhoto(new FileInputStream(f)); return; } catch (IOException e) { /* choose one instead */ }
            try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/png").addCategory(Intent.CATEGORY_OPENABLE), 7); } catch (ActivityNotFoundException e) { toast("Put the picture in the Download folder as my-car.png, then press Choose again."); }
        }
        @JavascriptInterface public void clearPhoto() { photo().delete(); }
        @JavascriptInterface public void share(boolean places) { Logs.zip(MainActivity.this, places, new Runnable() { public void run() {
            Intent i = new Intent(Intent.ACTION_SEND).setType("application/zip").putExtra(Intent.EXTRA_STREAM, LogProvider.ZIP).putExtra(Intent.EXTRA_SUBJECT, "DriveSense logs").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("DriveSense logs", LogProvider.ZIP));
            try { startActivity(Intent.createChooser(i, "Share the DriveSense logs").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); } catch (RuntimeException e) { toast("Saved in Download/DriveSense as " + Logs.ZIP); }
        } }, new Runnable() { public void run() { toast("The file could not be made. Is the storage full?"); } }); }
    }
}
