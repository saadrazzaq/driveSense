package com.msr.hamraah;
import android.content.Context; import android.os.*; import android.view.KeyEvent; import org.json.*;
/** Buttons on the steering wheel. Next, previous and play work by themselves. Others can be taught on the test page. */
final class Keys {
    interface Watcher { void key(String id, String name, String action, boolean learn); }
    static volatile Watcher watcher; static volatile boolean learn; private static long at; private static String lastId = "";
    static String standard(int code) { switch (code) { case KeyEvent.KEYCODE_MEDIA_NEXT: return "next"; case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return "prev"; case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case KeyEvent.KEYCODE_HEADSETHOOK: case KeyEvent.KEYCODE_MEDIA_PLAY: case KeyEvent.KEYCODE_MEDIA_PAUSE: return "play"; default: return ""; } }
    /** Buttons that must keep their own meaning. */
    static boolean system(int c) { return c == KeyEvent.KEYCODE_BACK || c == KeyEvent.KEYCODE_HOME || c == KeyEvent.KEYCODE_POWER || c == KeyEvent.KEYCODE_VOLUME_UP || c == KeyEvent.KEYCODE_VOLUME_DOWN || c == KeyEvent.KEYCODE_VOLUME_MUTE || c == KeyEvent.KEYCODE_UNKNOWN || c >= KeyEvent.KEYCODE_0 && c <= KeyEvent.KEYCODE_9 || c >= KeyEvent.KEYCODE_DPAD_UP && c <= KeyEvent.KEYCODE_DPAD_CENTER || c >= KeyEvent.KEYCODE_A && c <= KeyEvent.KEYCODE_SHIFT_RIGHT || c == KeyEvent.KEYCODE_SPACE || c == KeyEvent.KEYCODE_ENTER || c == KeyEvent.KEYCODE_DEL || c == KeyEvent.KEYCODE_TAB; }
    static String chosen(Context c, String id) { try { JSONObject o = new JSONObject(Prefs.json(c)).optJSONObject("keys"); return o == null ? null : o.optString(id, null); } catch (JSONException e) { return null; } }
    /** Returns what to do, or an empty text when the button is not for us. */
    static String press(Context c, String id, String name, String usual) {
        long n = SystemClock.elapsedRealtime(); if (id.equals(lastId) && n - at < 250) return "same"; Watcher w = watcher; String a = chosen(c, id); if (a == null) a = usual; if (learn || !a.isEmpty()) { at = n; lastId = id; }
        if (learn) { Logs.event(c, "wheel", id + " " + name + " " + a); if (w != null) w.key(id, name, a, true); return "same"; }
        return a;
    }
}
