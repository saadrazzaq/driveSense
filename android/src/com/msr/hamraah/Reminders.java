package com.msr.hamraah;
/** Decides which reminder to speak now. Plain Java, so it can be tested without a car. Times are milliseconds of the clock. */
final class Reminders {
    static final String[] EN = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"}, UR = {"فجر", "ظہر", "عصر", "مغرب", "عشاء"};
    long[] prayer = {}; int[] name = {}; long[] night = {}; long fogFrom, fogTo; private long prayerSaid, fogSaid, lightSaid, doorSaid, breakSaid, doorSince; private int doorCount;
    /** Modes: 0 off, 1 on; for prayer 2 means ten minutes before. drive is the length of this drive in ms, 0 when parked. Returns null or {English, Urdu, kind}. */
    String[] next(long now, long drive, double kmh, int mPrayer, int mBreak, int mFog, int mLights, int mDoors, boolean lightsOn, boolean door) {
        if (!door) { doorCount = 0; doorSince = 0; } else if (mDoors > 0 && kmh > 8) { if (doorSince == 0) doorSince = now; if (doorCount < 3 && now - doorSaid > 15000 && now - doorSince >= 0) { doorSaid = now; doorCount++; return new String[]{"A door is open", "دروازہ کھلا ہے", "door"}; } }
        if (drive <= 0) return null;
        if (mFog > 0 && fogTo > now && now > fogFrom - 1800000 && now - fogSaid > 10800000) { fogSaid = now; return now < fogFrom ? new String[]{"Fog is expected soon. Drive slowly", "جلد دھند متوقع ہے، آہستہ چلیں", "fog"} : new String[]{"Fog in this area. Drive slowly and use low beam", "اس علاقے میں دھند ہے، آہستہ چلیں اور لو بیم استعمال کریں", "fog"}; }
        if (mLights > 0 && !lightsOn && dark(now) && now - lightSaid > 5400000) { lightSaid = now; return new String[]{"It is dark. Check your headlights", "اندھیرا ہے، ہیڈلائٹس چیک کریں", "lights"}; }
        if (mPrayer > 0) for (int i = 0; i < prayer.length; i++) { long t = prayer[i] - (mPrayer == 2 ? 600000 : 0); if (now >= t && now < t + 180000 && prayer[i] != prayerSaid) { prayerSaid = prayer[i]; String e = EN[name[i]], u = UR[name[i]]; return mPrayer == 2 ? new String[]{e + " prayer is in ten minutes", u + " کی نماز میں دس منٹ باقی ہیں", "prayer"} : new String[]{"It is time for " + e + " prayer", u + " کی نماز کا وقت ہو گیا ہے", "prayer"}; } }
        if (mBreak > 0 && drive >= mBreak * 60000L && now - breakSaid > 2700000) { breakSaid = now; return new String[]{"You have been driving for a long time. Take a break when it is safe", "آپ کافی دیر سے گاڑی چلا رہے ہیں، محفوظ جگہ پر آرام کر لیں", "break"}; }
        return null;
    }
    boolean dark(long now) { for (int i = 0; i + 1 < night.length; i += 2) if (now > night[i] && now < night[i + 1]) return true; return false; }
}
