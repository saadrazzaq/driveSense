package com.msr.hamraah;
import android.content.Context; import android.graphics.*; import android.hardware.Camera; import android.os.*; import android.view.*; import android.widget.*;
/** Shows a camera of the panel with guide lines. It lets the camera go at once when it closes or fails, so that the panel's own reverse view can use it. */
@SuppressWarnings("deprecation") final class RearCamera extends FrameLayout implements TextureView.SurfaceTextureListener, Camera.PreviewCallback, Camera.ErrorCallback {
    interface Done { void closed(String why); }
    private final TextureView view; private final TextView note; private Camera cam; private int id; private boolean mirror, frame, open; private Done done; private final Handler main = new Handler(Looper.getMainLooper());
    RearCamera(Context c) {
        super(c); setBackgroundColor(0xff000000); setVisibility(GONE); view = new TextureView(c); view.setSurfaceTextureListener(this); addView(view, new LayoutParams(-1, -1, Gravity.CENTER)); addView(new Lines(c), new LayoutParams(-1, -1)); float d = getResources().getDisplayMetrics().heightPixels / 45f;
        note = new TextView(c); note.setTextColor(0xffffffff); note.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, d * 1.3f); note.setPadding((int) d, (int) (d * .7f), (int) d, (int) (d * .7f)); note.setBackgroundColor(0xb0000000); addView(note, new LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL));
        Button x = new Button(c); x.setText("Close"); x.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, d * 1.4f); x.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) { hide("closed by hand"); } }); LayoutParams p = new LayoutParams((int) (d * 9), (int) (d * 4.2f), Gravity.TOP | Gravity.RIGHT); p.setMargins(0, (int) d, (int) d, 0); addView(x, p);
    }
    static int count() { try { return Camera.getNumberOfCameras(); } catch (RuntimeException e) { return 0; } }
    boolean showing() { return open; }
    void show(int id, boolean mirror, String text, Done d) { if (open) return; open = true; this.id = id; this.mirror = mirror; done = d; note.setText(text); setVisibility(VISIBLE); bringToFront(); if (view.isAvailable()) start(view.getSurfaceTexture()); main.postDelayed(watch, 2500); }
    private final Runnable watch = new Runnable() { public void run() { if (open && !frame) hide("no picture"); } };
    private void start(SurfaceTexture t) {
        if (cam != null || !open) return; frame = false;
        try { cam = Camera.open(id); cam.setErrorCallback(this); Camera.Parameters p = cam.getParameters(); Camera.Size best = null; for (Camera.Size s : p.getSupportedPreviewSizes()) if (s.width <= 1280 && (best == null || s.width * s.height > best.width * best.height)) best = s; if (best != null) { p.setPreviewSize(best.width, best.height); cam.setParameters(p); } cam.setPreviewTexture(t); cam.setOneShotPreviewCallback(this); cam.startPreview(); view.setScaleX(mirror ? -1 : 1); }
        catch (Exception e) { hide("cannot open: " + e.getMessage()); }
    }
    void hide(String why) { if (!open) return; open = false; main.removeCallbacks(watch); setVisibility(GONE); if (cam != null) try { cam.setPreviewCallback(null); cam.stopPreview(); } catch (RuntimeException e) { /* gone already */ } finally { cam.release(); cam = null; } boolean f = frame; frame = false; if (done != null) done.closed(f && why.equals("no picture") ? "ended" : why); }
    @Override public void onPreviewFrame(byte[] d, Camera c) { frame = true; } @Override public void onError(int e, Camera c) { hide("camera error " + e); }
    @Override public void onSurfaceTextureAvailable(SurfaceTexture s, int w, int h) { start(s); } @Override public void onSurfaceTextureSizeChanged(SurfaceTexture s, int w, int h) { } @Override public void onSurfaceTextureUpdated(SurfaceTexture s) { } @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture s) { hide("screen closed"); return true; }
    /** Fixed guide lines. They do not know the real distance. */
    private static final class Lines extends View { private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); Lines(Context c) { super(c); }
        @Override protected void onDraw(Canvas g) { float w = getWidth(), h = getHeight(); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(h * .008f); int[] col = {0xffff4058, 0xffffc53a, 0xff43c97b}; float[] y = {.92f, .76f, .64f, .55f}; for (int i = 0; i < 3; i++) { p.setColor(col[i]); float a = half(y[i]), b = half(y[i + 1]); g.drawLine(w * (.5f - a), h * y[i], w * (.5f - b), h * y[i + 1], p); g.drawLine(w * (.5f + a), h * y[i], w * (.5f + b), h * y[i + 1], p); g.drawLine(w * (.5f - b), h * y[i + 1], w * (.5f - b + .06f), h * y[i + 1], p); g.drawLine(w * (.5f + b), h * y[i + 1], w * (.5f + b - .06f), h * y[i + 1], p); } }
        private static float half(float y) { return .12f + (y - .55f) * .72f; } }
}
