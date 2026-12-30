package com.msr.hamraah;
import android.content.*; import android.media.*; import android.os.*; import java.io.*; import java.net.*;
/** The travel dua (Quran 43:13-14). Your own recording Download/dua.mp3 or Download/DriveSense/dua.mp3 comes first. Otherwise the two verses are fetched once from Quran.com and kept. */
final class Dua {
    interface Watcher { void dua(String state); }
    static volatile Watcher watcher; private static final String FROM = "https://verses.quran.com/Alafasy/mp3/"; private static final String[] PART = {"043013.mp3", "043014.mp3"};
    /** The dua begins with the twelfth word of verse 13. */
    private static final int START_MS = 13070;
    private static MediaPlayer mp; private static boolean wasPlaying, busy; private static long triedAt; private static final Handler main = new Handler(Looper.getMainLooper());
    private static void tell(String s) { Watcher w = watcher; if (w != null) w.dua(s); }
    private static File own(Context c) { File d = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS); for (File f : new File[]{new File(d, "dua.mp3"), new File(d, "DriveSense/dua.mp3")}) if (f.canRead() && f.length() > 5000) return f; return null; }
    private static File part(Context c, int i) { return new File(c.getFilesDir(), "dua-" + PART[i]); }
    static String have(Context c) { return own(c) != null ? "own" : part(c, 0).exists() && part(c, 1).exists() ? "saved" : ""; }
    /** Fetches the two verses once. Quiet when there is no internet. */
    static void fetch(final Context x, final Runnable then) {
        final Context c = x.getApplicationContext(); if (busy || !have(c).isEmpty()) { if (then != null) main.post(then); return; } if (then == null && triedAt > 0 && SystemClock.elapsedRealtime() - triedAt < 600000) return; busy = true; triedAt = Math.max(1, SystemClock.elapsedRealtime());
        new Thread("dua") { @Override public void run() {
            try { for (int i = 0; i < 2; i++) { File f = part(c, i), t = new File(f.getPath() + ".part"); if (f.exists()) continue; HttpURLConnection h = (HttpURLConnection) new URL(FROM + PART[i]).openConnection(); h.setConnectTimeout(12000); h.setReadTimeout(20000); try { if (h.getResponseCode() != 200) throw new IOException("answer " + h.getResponseCode()); InputStream in = h.getInputStream(); OutputStream o = new FileOutputStream(t); try { byte[] b = new byte[16384]; int n; long all = 0; while ((n = in.read(b)) > 0 && (all += n) < 8000000) o.write(b, 0, n); } finally { o.close(); in.close(); } if (h.getContentLength() > 0 && t.length() != h.getContentLength() || t.length() < 5000 || !t.renameTo(f)) throw new IOException("not complete"); } finally { h.disconnect(); t.delete(); } } Logs.event(c, "dua", "recitation saved"); }
            catch (IOException e) { Logs.event(c, "dua", "not loaded: " + e); }
            busy = false; if (then != null) main.post(then);
        } }.start();
    }
    static void play(final Context x) { final Context c = x.getApplicationContext(); main.post(new Runnable() { public void run() {
        if (mp != null) { stop(c); return; } File f = own(c); if (f != null) { start(c, new File[]{f}, 0); return; } if (have(c).isEmpty()) { tell("loading"); fetch(c, new Runnable() { public void run() { if (have(c).isEmpty()) tell("none"); else if (mp == null) start(c, new File[]{part(c, 0), part(c, 1)}, START_MS); } }); return; } start(c, new File[]{part(c, 0), part(c, 1)}, START_MS);
    } }); }
    private static void start(final Context c, File[] f, int from) { Player p = Player.get(c); wasPlaying = p.playing(); if (wasPlaying) p.key("play"); tell("on"); Logs.event(c, "dua", "playing"); one(c, f, 0, from); }
    private static void one(final Context c, final File[] f, final int i, final int from) {
        final MediaPlayer m = new MediaPlayer(); mp = m;
        try { m.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()); FileInputStream in = new FileInputStream(f[i]); try { m.setDataSource(in.getFD()); } finally { in.close(); } m.prepare();
            m.setOnCompletionListener(new MediaPlayer.OnCompletionListener() { public void onCompletion(MediaPlayer q) { if (mp != m) return; m.release(); if (i + 1 < f.length) one(c, f, i + 1, 0); else { mp = null; end(c); } } }); m.setOnErrorListener(new MediaPlayer.OnErrorListener() { public boolean onError(MediaPlayer q, int a, int b) { Logs.event(c, "dua", "cannot play, " + a); if (mp == m) stop(c); return true; } });
            if (from > 0) { m.setOnSeekCompleteListener(new MediaPlayer.OnSeekCompleteListener() { public void onSeekComplete(MediaPlayer q) { if (mp == m) m.start(); } }); m.seekTo(from); } else m.start();
        } catch (IOException e) { fail(c, f[i], e); } catch (RuntimeException e) { fail(c, f[i], e); }
    }
    private static void fail(Context c, File f, Exception e) { Logs.event(c, "dua", e.toString()); if (f.getName().startsWith("dua-0")) f.delete(); if (mp != null) mp.release(); mp = null; end(c); tell("none"); }
    static void stop(final Context c) { main.post(new Runnable() { public void run() { if (mp == null) return; MediaPlayer m = mp; mp = null; m.release(); end(c); } }); }
    private static void end(Context c) { if (wasPlaying && !Player.get(c).playing()) Player.get(c).key("play"); wasPlaying = false; tell("off"); }
}
