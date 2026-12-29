package com.msr.hamraah;
import android.bluetooth.*; import android.content.*; import android.os.*; import java.io.*; import java.util.*; import org.json.*;
/** Talks to a paired Bluetooth OBD2 adapter. It asks only the reading questions in ObdData. */
final class Obd extends Thread {
    interface Watcher { void obd(String json); }
    static volatile Watcher watcher; static volatile double speed = -1; static volatile long speedAt; private static Obd one; private final Context c; private final String mac; private volatile boolean end; private volatile BluetoothSocket s; private FileOutputStream file; private int bad;
    private Obd(Context c, String mac) { super("obd"); this.c = c; this.mac = mac; }
    static synchronized void use(Context c, String mac) { if (one != null && one.isAlive() && one.mac.equals(mac)) return; if (one != null) { one.end = true; one.interrupt(); one.close(); } one = null; speed = -1; if (mac != null && !mac.isEmpty()) { one = new Obd(c.getApplicationContext(), mac); one.start(); } else tell("{\"state\":\"off\"}"); }
    static String paired() { JSONArray a = new JSONArray(); try { BluetoothAdapter b = BluetoothAdapter.getDefaultAdapter(); if (b != null) for (BluetoothDevice d : b.getBondedDevices()) a.put(new JSONObject().put("n", String.valueOf(d.getName())).put("m", d.getAddress())); } catch (Exception e) { /* Bluetooth is off or not allowed */ } return a.toString(); }
    private static void tell(String j) { Watcher w = watcher; if (w != null) w.obd(j); }
    private void close() { try { if (s != null) s.close(); } catch (IOException e) { /* closed already */ } s = null; }
    private String ask(String q) throws IOException {
        if (!ObdData.allowed(q)) throw new IOException("not a reading question"); InputStream in = s.getInputStream(); while (in.available() > 0) in.read(); s.getOutputStream().write((q + "\r").getBytes("US-ASCII")); s.getOutputStream().flush();
        StringBuilder b = new StringBuilder(); long t = SystemClock.elapsedRealtime(); while (SystemClock.elapsedRealtime() - t < 6000) { if (end) throw new IOException("ended"); if (in.available() > 0) { int x = in.read(); if (x < 0) throw new IOException("lost"); if (x == '>') return b.toString(); if (x != 0) b.append((char) x); } else SystemClock.sleep(4); } if (++bad > 3) throw new IOException("no answer"); return "";
    }
    @Override public void run() {
        int wait = 5000; while (!end) {
            try {
                tell("{\"state\":\"connecting\"}"); BluetoothDevice d = BluetoothAdapter.getDefaultAdapter().getRemoteDevice(mac); UUID u = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
                try { s = d.createRfcommSocketToServiceRecord(u); s.connect(); } catch (IOException e) { close(); if (end) return; s = d.createInsecureRfcommSocketToServiceRecord(u); s.connect(); }
                bad = 0; for (String q : new String[]{"ATZ", "ATE0", "ATL0", "ATS0", "ATH0", "ATSP0"}) ask(q); String ok = ask("0100"); if (!ok.replaceAll("\\s", "").contains("4100")) throw new IOException("the car does not answer (" + ok.trim() + "). Is the ignition on?");
                Logs.event(c, "obd", "connected"); wait = 5000; loop();
            } catch (IOException e) { if (!end) Logs.event(c, "obd", String.valueOf(e.getMessage())); } catch (RuntimeException e) { Logs.event(c, "obd", e.toString()); }
            speed = -1; close(); try { if (file != null) file.close(); } catch (IOException e) { /* closed */ } file = null; if (end) return; tell("{\"state\":\"waiting\"}"); try { Thread.sleep(wait); } catch (InterruptedException e) { return; } wait = Math.min(60000, wait * 2);
        }
    }
    private void loop() throws IOException {
        ObdData o = new ObdData(); Set<String> no = new HashSet<String>(); int n = 0, misses = 0; long wrote = 0;
        while (!end) {
            boolean any = false; for (String q : ObdData.FAST) if (o.take(q, ask(q))) { any = true; if (q.equals("010D")) { speed = o.speed; speedAt = SystemClock.elapsedRealtime(); } } misses = any ? 0 : misses + 1; if (misses > 8) throw new IOException("the car stopped answering");
            String q = ObdData.SLOW[n++ % ObdData.SLOW.length]; if (!no.contains(q) && !(q.equals("03") && n > 14 && n % 700 != 0) && !o.take(q, ask(q)) && n > 20) no.add(q);
            try { JSONObject j = new JSONObject().put("state", "on").put("v", o.speed); if (o.rpm >= 0) j.put("rpm", Math.round(o.rpm)); if (o.temp > -60) j.put("temp", o.temp); if (o.fuel >= 0) j.put("fuel", Math.round(o.fuel)); if (o.load >= 0) j.put("load", Math.round(o.load)); if (o.volt > 0) j.put("volt", Math.round(o.volt * 10) / 10.0); if (o.lph >= 0) j.put("lph", o.lph); if (o.codesRead) j.put("codes", new JSONArray(o.codes)); tell(j.toString()); } catch (JSONException e) { /* plain numbers */ }
            long t = SystemClock.elapsedRealtime(); if (t - wrote > 1000) { wrote = t; try { if (file == null) { File f = new File(Logs.dir(c), "obd-" + Logs.stamp("yyyyMMdd-HHmmss") + ".csv"); file = new FileOutputStream(f, true); file.write("time,kmh,rpm,temp_c,fuel_pct,load_pct,volt,litres_h,codes\n".getBytes("UTF-8")); } file.write(String.format(Locale.US, "%s,%.0f,%.0f,%.0f,%.0f,%.0f,%.1f,%.1f,%s%n", Logs.stamp("yyyy-MM-dd HH:mm:ss.SSS"), o.speed, o.rpm, o.temp, o.fuel, o.load, o.volt, o.lph, o.codes.toString().replace(",", ";")).getBytes("UTF-8")); } catch (IOException e) { file = null; } }
        }
    }
}
