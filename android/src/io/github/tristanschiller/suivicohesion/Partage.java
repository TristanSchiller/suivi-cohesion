package io.github.tristanschiller.suivicohesion;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Prête en lecture seule le bilan à partager. Seule l'application choisie dans le menu de partage y a accès. */
public class Partage extends ContentProvider {
    static final String DOSSIER = "partage";

    static Uri adresse(File f) {
        return new Uri.Builder().scheme("content").authority("io.github.tristanschiller.suivicohesion.partage").appendPath(f.getName()).build();
    }

    private File fichier(Uri u) throws FileNotFoundException {
        String nom = u.getLastPathSegment();
        File f = nom == null ? null : new File(new File(getContext().getCacheDir(), DOSSIER), new File(nom).getName());
        if (f == null || !f.isFile()) throw new FileNotFoundException();
        return f;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(fichier(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri u, String[] colonnes, String s, String[] a, String tri) {
        String[] c = colonnes != null ? colonnes : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor r = new MatrixCursor(c);
        try {
            File f = fichier(u);
            Object[] v = new Object[c.length];
            for (int i = 0; i < c.length; i++) v[i] = OpenableColumns.DISPLAY_NAME.equals(c[i]) ? f.getName() : OpenableColumns.SIZE.equals(c[i]) ? (Object) f.length() : null;
            r.addRow(v);
        } catch (FileNotFoundException e) { /* liste vide */ }
        return r;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "text/plain"; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
