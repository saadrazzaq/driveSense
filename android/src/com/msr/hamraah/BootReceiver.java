package com.msr.hamraah;
import android.content.*;
/** Runs when the panel has started, or when the key is turned on a panel that only slept. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String a = String.valueOf(i.getAction()); if (!a.startsWith("android.intent.action.") && !Wake.keyOn(a)) return;
        Logs.event(c, "boot", a); DriveService.start(c); if (!a.endsWith("MY_PACKAGE_REPLACED") || Updater.cameFromHere(c)) Starter.open(c, a);
    }
}
