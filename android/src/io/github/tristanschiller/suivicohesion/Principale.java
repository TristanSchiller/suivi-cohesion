package io.github.tristanschiller.suivicohesion;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Affiche l'application web rangée dans l'APK (assets/app), sans aucun accès au réseau. */
public class Principale extends Activity {
    // Domaine réservé par Google aux contenus locaux : il donne une origine https stable, à laquelle les parties enregistrées sont attachées. Ne pas le changer.
    static final String HOTE = "appassets.androidplatform.net";
    static final String DEPART = "https://" + HOTE + "/index.html";
    static final int CHOISIR = 1;

    private WebView page;
    private ValueCallback<Uri[]> choix;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        page = new WebView(this);
        page.setBackgroundColor(getResources().getColor(R.color.papier, null));
        FrameLayout cadre = new FrameLayout(this);
        cadre.setBackgroundColor(getResources().getColor(R.color.vert, null));
        cadre.addView(page, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        cadre.setOnApplyWindowInsetsListener(new Marges());
        setContentView(cadre);

        WebSettings r = page.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        page.setWebViewClient(new Contenu());
        page.setWebChromeClient(new Fichiers());
        page.addJavascriptInterface(new Pont(), "AndroidPont");
        if (etat == null || page.restoreState(etat) == null) page.loadUrl(DEPART);
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        page.saveState(etat);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (page.canGoBack()) page.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        ((FrameLayout) page.getParent()).removeView(page);
        page.destroy();
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int code, int resultat, Intent d) {
        if (code != CHOISIR || choix == null) return;
        Uri u = resultat == RESULT_OK && d != null ? d.getData() : null;
        Log.i("Cohesion", "choix de fichier : code " + resultat + (u == null ? ", rien" : ", un fichier"));
        choix.onReceiveValue(u == null ? null : new Uri[] {u});
        choix = null;
    }

    /** Laisse la place des barres du système et du clavier : Android 15 dessine sinon dessous. */
    private static class Marges implements View.OnApplyWindowInsetsListener {
        @Override
        @SuppressWarnings("deprecation")
        public WindowInsets onApplyWindowInsets(View v, WindowInsets w) {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(w.getSystemWindowInsetLeft(), w.getSystemWindowInsetTop(), w.getSystemWindowInsetRight(), w.getSystemWindowInsetBottom());
            return w.consumeSystemWindowInsets();
        }
    }

    /** Sert les fichiers de l'APK et envoie les autres liens au navigateur. */
    private class Contenu extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (HOTE.equals(u.getHost())) {
                String chemin = u.getPath();
                if (chemin != null && !chemin.contains("..")) {
                    try {
                        return reponse(200, "OK", type(chemin), getAssets().open("app" + chemin));
                    } catch (IOException e) { /* fichier absent */ }
                }
            }
            return reponse(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]));
        }

        private WebResourceResponse reponse(int code, String mot, String type, java.io.InputStream corps) {
            Map<String, String> entetes = new HashMap<String, String>();
            entetes.put("Cache-Control", "no-store"); // après une mise à jour, aucune ancienne version ne reste
            boolean texte = type.startsWith("text/") || type.contains("json");
            return new WebResourceResponse(type, texte ? "utf-8" : null, code, mot, entetes, corps);
        }

        private String type(String chemin) {
            String f = chemin.substring(chemin.lastIndexOf('.') + 1);
            if (f.equals("html")) return "text/html";
            if (f.equals("js")) return "text/javascript";
            if (f.equals("css")) return "text/css";
            if (f.equals("json")) return "application/json";
            if (f.equals("webmanifest")) return "application/manifest+json";
            if (f.equals("webp")) return "image/webp";
            if (f.equals("png")) return "image/png";
            if (f.equals("woff2")) return "font/woff2";
            return "text/plain";
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (HOTE.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) ouvrir(new Intent(Intent.ACTION_VIEW, u));
            return true;
        }
    }

    /** « Choisir un fichier » ouvre le sélecteur du téléphone. */
    private class Fichiers extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> suite, FileChooserParams p) {
            if (choix != null) choix.onReceiveValue(null);
            choix = suite;
            // Tous les types : les messageries ne donnent pas toujours le bon type à un fichier .txt. L'application vérifie ensuite le contenu.
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try {
                startActivityForResult(i, CHOISIR);
            } catch (ActivityNotFoundException e) {
                choix = null;
                return false;
            }
            return true;
        }
    }

    private void ouvrir(Intent i) {
        try { startActivity(i); } catch (ActivityNotFoundException e) { /* aucune application pour ce lien */ }
    }

    /** Appelé par pont.js, qui complète ce que WebView n'offre pas à la page. */
    private class Pont {
        @JavascriptInterface
        public boolean partager(String nom, String contenu) {
            final Uri u;
            try {
                File dossier = new File(getCacheDir(), Partage.DOSSIER);
                if (!dossier.isDirectory() && !dossier.mkdirs()) return false;
                File[] anciens = dossier.listFiles();
                if (anciens != null) for (File f : anciens) f.delete();
                File f = new File(dossier, new File(nom).getName());
                FileOutputStream s = new FileOutputStream(f);
                try { s.write(contenu.getBytes("UTF-8")); } finally { s.close(); }
                u = Partage.adresse(f);
            } catch (IOException e) {
                return false;
            }
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_SUBJECT, nom).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri(nom, u)); // donne le droit de lecture à l'application choisie
            final Intent menu = Intent.createChooser(i, nom);
            runOnUiThread(new Runnable() { @Override public void run() { ouvrir(menu); } });
            return true;
        }

        @JavascriptInterface
        public void copier(final String texte) {
            runOnUiThread(new Runnable() { @Override public void run() {
                ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Bilan", texte));
            } });
        }
    }
}
