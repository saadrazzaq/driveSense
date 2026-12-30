package com.msr.hamraah;
import android.content.*; import android.content.pm.*; import android.os.*; import android.provider.Settings;
/** Brings DriveSense to the screen when the car starts. */
final class Starter {
    private static final int[] TRY_MS = {300, 5000, 14000};
    private static final Handler main = new Handler(Looper.getMainLooper()); private static int run;
    /** Some panels put their own screen on top after starting, so it tries again until DriveSense was once in front. */
    static void open(final Context x, final String why) {
        final Context c = x.getApplicationContext(); if (Prefs.num(c, "boot", 1) == 0) return; final int me = ++run; final boolean[] seen = {false};
        for (int t : TRY_MS) main.postDelayed(new Runnable() { public void run() { if (me != run || seen[0]) return; if (DriveService.watcher != null) { seen[0] = true; return; } try { c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); Logs.event(c, "start", "opening after " + why); } catch (RuntimeException e) { Logs.event(c, "start", "not opened: " + e.getMessage()); } } }, t);
    }
    static boolean home(Context c) { try { ResolveInfo r = c.getPackageManager().resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY); return r != null && c.getPackageName().equals(r.activityInfo.packageName); } catch (RuntimeException e) { return false; } }
    /** From Android 10 on an app may open itself only with this permission, or as the home screen. */
    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 29 || home(c) || Settings.canDrawOverlays(c); }
}
