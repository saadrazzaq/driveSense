package com.msr.hamraah;
import android.content.*; import android.database.*; import android.net.Uri; import android.os.ParcelFileDescriptor; import android.provider.OpenableColumns; import java.io.*;
/** Hands the one log ZIP to the app that you choose in the share window. */
public class LogProvider extends ContentProvider {
    static final Uri ZIP = Uri.parse("content://com.msr.hamraah.logs/" + Logs.ZIP);
    private File file(Uri u) throws FileNotFoundException { if (!ZIP.equals(u)) throw new FileNotFoundException(); return new File(Logs.dir(getContext()), Logs.ZIP); }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "application/zip"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String m) throws FileNotFoundException { return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY); }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}); try { c.addRow(new Object[]{Logs.ZIP, file(u).length()}); } catch (FileNotFoundException e) { /* nothing to show */ } return c; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
