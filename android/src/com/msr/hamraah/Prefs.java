package com.msr.hamraah;
import android.content.*; import org.json.*;
final class Prefs {
    static SharedPreferences of(Context c) { return c.getApplicationContext().getSharedPreferences("hamraah", 0); }
    static String json(Context c) { return of(c).getString("ui", "{}"); }
    static String text(Context c, String k) { try { return new JSONObject(json(c)).optString(k, ""); } catch (JSONException e) { return ""; } }
    static int num(Context c, String k, int d) { try { return new JSONObject(json(c)).optInt(k, d); } catch (JSONException e) { return d; } }
}
