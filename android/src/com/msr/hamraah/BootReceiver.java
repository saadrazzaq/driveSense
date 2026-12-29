package com.msr.hamraah;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String a = String.valueOf(i.getAction()); if (!a.startsWith("android.intent.action.")) return;
        Logs.event(c, "boot", a);
        if (Prefs.num(c, "boot", 1) == 0) return;
        DriveService.start(c);
        try { c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (RuntimeException e) { Logs.event(c, "boot", "screen not opened: " + e.getMessage()); }
    }
}
