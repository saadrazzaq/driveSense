package com.msr.hamraah;
import android.content.*; import org.json.*;
final class Prefs {
    static SharedPreferences of(Context c) { return c.getApplicationContext().getSharedPreferences("hamraah", 0); }
    static String json(Context c) { return of(c).getString("ui", "{}"); }
    static String text(Context c, String k) { try { return new JSONObject(json(c)).optString(k, ""); } catch (JSONException e) { return ""; } }
    static int num(Context c, String k, int d) { try { return new JSONObject(json(c)).optInt(k, d); } catch (JSONException e) { return d; } }
    static void clock(Context c) { SharedPreferences p = of(c); String z = "pk"; try { z = new JSONObject(json(c)).optString("zone", "pk"); } catch (JSONException e) { /* the default */ } Clock.zone(z); if (Clock.heard) return; Clock.mode = p.getString("clock_mode", "gps"); Clock.offset = p.getLong("clock_offset", 0); Clock.shift = p.getLong("clock_shift", 0); Clock.shifted = p.getBoolean("clock_shifted", false); }
    static void keepClock(Context c) { of(c).edit().putString("clock_mode", Clock.mode).putLong("clock_offset", Clock.offset).putLong("clock_shift", Clock.shift).putBoolean("clock_shifted", Clock.shifted).apply(); }
}
