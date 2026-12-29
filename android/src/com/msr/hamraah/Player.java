package com.msr.hamraah;
import android.content.*; import android.database.Cursor; import android.graphics.*; import android.media.*; import android.media.session.*; import android.os.*; import android.provider.MediaStore; import android.util.Base64; import java.io.*; import java.util.*; import org.json.*;
/** Plays the music files of the panel and of USB sticks. Everything runs on the main thread except the search for files. */
final class Player implements MediaPlayer.OnPreparedListener, MediaPlayer.OnCompletionListener, MediaPlayer.OnErrorListener, AudioManager.OnAudioFocusChangeListener {
    static final class Song { String path, title, artist = "", from; }
    interface Screen { void songs(int count, boolean searching); }
    static volatile Screen screen; private static Player one;
    static synchronized Player get(Context c) { if (one == null) one = new Player(c.getApplicationContext()); return one; }
    private static final int MAX = 6000;
    private final Context c; private final Handler main = new Handler(Looper.getMainLooper()); private final AudioManager audio; private final Queue queue = new Queue(new Random()); private MediaSession session;
    private volatile List<Song> songs = new ArrayList<Song>(); private volatile boolean searching, again; private volatile String title = "", artist = "", art = "", path = "";
    private MediaPlayer mp; private boolean ready, want, focus, resume, shuffle; private int startAt, failed; private String from = "all"; volatile boolean own;
    private Player(Context c) { this.c = c; audio = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE); SharedPreferences p = Prefs.of(c); shuffle = p.getBoolean("shuffle", false); from = p.getString("songs_from", "all"); String last = p.getString("song", ""); if (!last.isEmpty()) { path = last; title = Queue.nice(new File(last).getName()); startAt = p.getInt("song_at", 0); own = true; } search(); }
    // ---- finding the files
    private static void root(Set<String> s, File f) { try { if (f != null && f.isDirectory() && f.canRead()) s.add(f.getCanonicalPath()); } catch (IOException e) { /* not usable */ } }
    private Map<String, String> roots() {
        LinkedHashSet<String> panel = new LinkedHashSet<String>(), usb = new LinkedHashSet<String>(); root(panel, Environment.getExternalStorageDirectory());
        try { Object sm = c.getSystemService(Context.STORAGE_SERVICE); String[] v = (String[]) sm.getClass().getMethod("getVolumePaths").invoke(sm); for (String x : v) root(usb, new File(x)); } catch (Exception e) { /* the folders below are tried too */ }
        File[] d = new File("/storage").listFiles(); if (d != null) for (File f : d) if (!f.getName().equals("self") && !f.getName().equals("emulated")) root(usb, f);
        d = new File("/mnt").listFiles(); if (d != null) for (File f : d) if (f.getName().toLowerCase(Locale.US).matches(".*(usb|udisk|sdcard1|extsd|external).*")) root(usb, f);
        usb.removeAll(panel); LinkedHashMap<String, String> m = new LinkedHashMap<String, String>(); for (String s : panel) m.put(s, "panel"); for (String s : usb) m.put(s, "usb"); return m;
    }
    private void walk(File dir, String from, int depth, Map<String, Song> out) {
        File[] l = dir.listFiles(); if (l == null) return;
        for (File f : l) { if (out.size() >= MAX) return; String n = f.getName(); if (f.isDirectory()) { if (depth < 9 && !n.startsWith(".") && !n.equals("Android") && !n.equals("LOST.DIR") && !n.equals("Ringtones") && !n.equals("Notifications") && !n.equals("Alarms")) walk(f, from, depth + 1, out); } else if (Queue.isSong(n) && f.length() > 60000) { String p = f.getPath(); if (!out.containsKey(p)) { Song s = new Song(); s.path = p; s.title = Queue.nice(n); s.from = from; out.put(p, s); } } }
    }
    private void names(Map<String, Song> m) {
        Cursor q = null; try { q = c.getContentResolver().query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, new String[]{MediaStore.Audio.Media.DATA, MediaStore.Audio.Media.TITLE, MediaStore.Audio.Media.ARTIST}, null, null, null);
            if (q != null) while (q.moveToNext()) { Song s = m.get(q.getString(0)); if (s == null) continue; String t = q.getString(1), a = q.getString(2); if (t != null && t.trim().length() > 1 && !s.path.contains("/" + t + ".")) s.title = t.trim(); if (a != null && !a.startsWith("<")) s.artist = a.trim(); } } catch (RuntimeException e) { /* names of the files are used */ } finally { if (q != null) q.close(); }
    }
    synchronized void search() {
        if (searching) { again = true; return; } searching = true; tell();
        new Thread("songs") { @Override public void run() {
            setPriority(MIN_PRIORITY); LinkedHashMap<String, Song> m = new LinkedHashMap<String, Song>(); StringBuilder b = new StringBuilder(); long t = SystemClock.elapsedRealtime();
            try { for (Map.Entry<String, String> r : roots().entrySet()) { int n = m.size(); walk(new File(r.getKey()), r.getValue(), 0, m); b.append(r.getValue()).append(' ').append(r.getKey()).append('=').append(m.size() - n).append("; "); } names(m); } catch (RuntimeException e) { b.append(e); }
            ArrayList<Song> l = new ArrayList<Song>(m.values()); Collections.sort(l, new Comparator<Song>() { public int compare(Song x, Song y) { return x.title.compareToIgnoreCase(y.title); } });
            songs = l; Logs.event(c, "music", "found " + l.size() + " songs in " + (SystemClock.elapsedRealtime() - t) + " ms: " + b);
            boolean more; synchronized (Player.this) { searching = false; more = again; again = false; } main.post(new Runnable() { public void run() { order(); } }); if (more) search(); else tell();
        } }.start();
    }
    private void tell() { Screen s = screen; if (s != null) s.songs(songs.size(), searching); }
    private void order() { ArrayList<String> l = new ArrayList<String>(); for (Song s : songs) if (from.equals("all") || s.from.equals(from)) l.add(s.path); queue.set(l, path, shuffle); }
    String list() { try { JSONArray a = new JSONArray(); for (Song s : songs) a.put(new JSONArray().put(s.path).put(s.title).put(s.artist).put(s.from)); return new JSONObject().put("songs", a).put("searching", searching).put("shuffle", shuffle).put("from", from).toString(); } catch (JSONException e) { return "{\"songs\":[]}"; } }
    // ---- playing
    void play(final String p, final String where) { main.post(new Runnable() { public void run() { boolean known = false; for (Song s : songs) if (s.path.equals(p)) { known = true; break; } if (!known) return; from = where.equals("usb") || where.equals("panel") ? where : "all"; Prefs.of(c).edit().putString("songs_from", from).apply(); failed = 0; startAt = 0; load(p); order(); } }); }
    void shuffle(final boolean on) { main.post(new Runnable() { public void run() { shuffle = on; Prefs.of(c).edit().putBoolean("shuffle", on).apply(); order(); } }); }
    void seek(final int ms) { main.post(new Runnable() { public void run() { if (mp != null && ready) { mp.seekTo(Math.max(0, Math.min(ms, mp.getDuration() - 500))); state(); } } }); }
    void key(final String k) { main.post(new Runnable() { public void run() { if (k.equals("play")) toggle(); else if (k.equals("next")) go(1); else if (mp != null && ready && mp.getCurrentPosition() > 4000) { mp.seekTo(0); state(); } else go(-1); } }); }
    private void toggle() { if (mp == null) { if (path.isEmpty()) go(1); else load(path); return; } if (!ready) { want = !want; return; } if (mp.isPlaying()) pause(); else begin(); }
    private void go(int d) { String p = queue.step(d); if (p != null) { startAt = 0; load(p); } }
    private void load(String p) {
        drop(); own = true; want = true; path = p; art = ""; title = Queue.nice(new File(p).getName()); artist = ""; for (Song s : songs) if (s.path.equals(p)) { title = s.title; artist = s.artist; break; }
        mp = new MediaPlayer(); mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()); mp.setOnPreparedListener(this); mp.setOnCompletionListener(this); mp.setOnErrorListener(this);
        try { FileInputStream f = new FileInputStream(p); try { mp.setDataSource(f.getFD()); } finally { f.close(); } mp.prepareAsync(); tags(p); } catch (IOException e) { onError(mp, 0, 0); } catch (RuntimeException e) { onError(mp, 0, 0); }
        Prefs.of(c).edit().putString("song", p).putInt("song_at", 0).apply();
    }
    private void tags(final String p) { new Thread("tags") { @Override public void run() {
        String t = null, a = null, pic = ""; MediaMetadataRetriever r = new MediaMetadataRetriever();
        try { r.setDataSource(p); t = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE); a = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST); byte[] b = r.getEmbeddedPicture(); if (b != null) { BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeByteArray(b, 0, b.length, o); o.inSampleSize = Math.max(1, Math.min(o.outWidth, o.outHeight) / 160); o.inJustDecodeBounds = false; Bitmap i = BitmapFactory.decodeByteArray(b, 0, b.length, o); if (i != null) { ByteArrayOutputStream s = new ByteArrayOutputStream(); Bitmap.createScaledBitmap(i, 150, 150, true).compress(Bitmap.CompressFormat.JPEG, 85, s); pic = Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP); } } } catch (RuntimeException e) { /* no tags in this file */ } catch (OutOfMemoryError e) { /* picture too large */ } finally { try { r.release(); } catch (Exception e) { /* closed */ } }
        final String ft = t, fa = a, fp = pic; main.post(new Runnable() { public void run() { if (!p.equals(path)) return; if (ft != null && ft.trim().length() > 1) title = ft.trim(); if (fa != null) artist = fa.trim(); art = fp; state(); } });
    } }.start(); }
    @Override public void onPrepared(MediaPlayer m) { if (m != mp) return; ready = true; failed = 0; if (startAt > 0 && startAt < m.getDuration() - 5000) m.seekTo(startAt); startAt = 0; if (want) begin(); else state(); }
    @Override public void onCompletion(MediaPlayer m) { if (m == mp && ready) go(1); }
    @Override public boolean onError(MediaPlayer m, int w, int x) { if (m != mp) return true; Logs.event(c, "music", "cannot play " + new File(path).getName() + " (" + w + "/" + x + ")"); drop(); if (want && ++failed < 6 && queue.size() > 1 && new File(path).exists()) go(1); else { want = false; state(); } return true; }
    private void begin() {
        if (!focus) focus = audio.requestAudioFocus(this, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED; if (!focus) { want = false; state(); return; }
        want = true; mp.setVolume(1, 1); mp.start(); own = true; if (session == null) try { session = new MediaSession(c, "DriveSense"); session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS); session.setCallback(new MediaSession.Callback() { @Override public void onPlay() { if (mp == null || ready && !mp.isPlaying()) toggle(); } @Override public void onPause() { pause(); } @Override public void onStop() { pause(); } @Override public void onSkipToNext() { go(1); } @Override public void onSkipToPrevious() { key("prev"); } @Override public void onSeekTo(long p) { seek((int) p); } }, main); } catch (RuntimeException e) { session = null; }
        if (session != null) session.setActive(true); state();
    }
    private void pause() { want = false; if (mp != null && ready && mp.isPlaying()) { mp.pause(); remember(); } state(); }
    private void drop() { if (mp != null) { MediaPlayer m = mp; mp = null; ready = false; m.setOnErrorListener(null); m.setOnCompletionListener(null); m.release(); } ready = false; }
    void remember() { if (mp != null && ready) Prefs.of(c).edit().putInt("song_at", mp.getCurrentPosition()).apply(); }
    void bump() { main.post(new Runnable() { public void run() { if (playing()) { mp.setVolume(.3f, .3f); main.postDelayed(new Runnable() { public void run() { if (mp != null) mp.setVolume(1, 1); } }, 1000); } } }); }
    boolean playing() { try { return mp != null && ready && mp.isPlaying(); } catch (IllegalStateException e) { return false; } }
    /** A USB stick was pulled out. */
    void gone(String root) { if (root != null && path.startsWith(root + "/")) { remember(); drop(); want = false; state(); } search(); }
    @Override public void onAudioFocusChange(int f) {
        if (f == AudioManager.AUDIOFOCUS_GAIN) { focus = true; if (mp != null) mp.setVolume(1, 1); if (resume) { resume = false; if (mp != null && ready) begin(); } }
        else if (f == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) { if (mp != null) mp.setVolume(.25f, .25f); }
        else if (f == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) { boolean p = playing(); pause(); resume = p; }
        else if (f == AudioManager.AUDIOFOCUS_LOSS) { focus = false; resume = false; pause(); }
    }
    private void state() {
        if (session == null) return; try { session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, title).putString(MediaMetadata.METADATA_KEY_ARTIST, artist).putLong(MediaMetadata.METADATA_KEY_DURATION, mp != null && ready ? mp.getDuration() : 0).build());
            session.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_SEEK_TO).setState(playing() ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, mp != null && ready ? mp.getCurrentPosition() : 0, 1).build()); } catch (RuntimeException e) { /* the buttons on the screen still work */ }
    }
    JSONObject now() throws JSONException { return new JSONObject().put("own", true).put("title", path.isEmpty() ? null : title).put("artist", artist).put("art", art).put("playing", playing()).put("path", path).put("dur", mp != null && ready ? mp.getDuration() : 0).put("pos", mp != null && ready ? mp.getCurrentPosition() : startAt); }
}
