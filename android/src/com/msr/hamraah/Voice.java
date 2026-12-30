package com.msr.hamraah;
import android.content.Context; import android.media.*; import android.os.Bundle; import android.speech.tts.*; import java.util.*;
final class Voice implements TextToSpeech.OnInitListener {
    private final Context c; private TextToSpeech t; private boolean ready; private String waiting, lang; private static Voice one; static synchronized Voice get(Context c) { if (one == null) one = new Voice(c); return one; } private Voice(Context c) { this.c = c.getApplicationContext(); }
    /** Returns nothing. When the panel has no Urdu voice, the English words are spoken. */
    void say(String en, String ur, String l) { waiting = l.equals("ur") ? ur + "\n" + en : "\n" + en; lang = l; if (t == null) try { t = new TextToSpeech(c, this); } catch (RuntimeException e) { Logs.event(c, "voice", e.toString()); } else if (ready) speak(); }
    @Override public void onInit(int s) { ready = s == TextToSpeech.SUCCESS; Logs.event(c, "voice", ready ? "ready" : "no voice on this panel"); if (ready) { t.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()); speak(); } }
    boolean urdu() { try { return ready && t.isLanguageAvailable(new Locale("ur")) >= 0; } catch (RuntimeException e) { return false; } }
    private void speak() { if (waiting == null) return; String[] w = waiting.split("\n", 2); waiting = null; try { boolean u = "ur".equals(lang) && !w[0].isEmpty() && urdu(); t.setLanguage(u ? new Locale("ur") : Locale.US); Player.get(c).bump(); t.speak(u ? w[0] : w[1], TextToSpeech.QUEUE_FLUSH, new Bundle(), "a"); } catch (RuntimeException e) { Logs.event(c, "voice", e.toString()); } }
    void close() { if (t != null) t.shutdown(); t = null; ready = false; }
}
