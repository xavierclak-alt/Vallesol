package com.valletropolis.game;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import android.content.SharedPreferences;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;

public class Main extends Activity {
  WebView web; ValueCallback<Uri[]> cb;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this); setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true);
    s.setAllowFileAccess(true); s.setAllowFileAccessFromFileURLs(true); s.setAllowUniversalAccessFromFileURLs(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(this, "Android");
    web.setWebViewClient(new WebViewClient());
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> c, FileChooserParams p) {
        if (cb != null) cb.onReceiveValue(null); cb = c;
        try { startActivityForResult(p.createIntent(), 1); } catch (Exception e) { cb = null; return false; }
        return true;
      }
    });
    if (urlActualizacion().length() == 0) { web.loadUrl(paginaActual()); return; }
    /* con internet: primero se mira si hay versión nueva (máx. ~20 s) y luego se abre el juego ya actualizado */
    web.loadDataWithBaseURL(null, "<body style='margin:0;background:#101418;color:#cfe3e8;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh'>Valletrópolis · buscando actualización…</body>", "text/html", "UTF-8", null);
    buscarActualizacion();
  }

  /* Actualización automática: assets/update-url.txt trae la dirección (vacía = sin actualización).
     En esa dirección debe haber version.json ({"v":123}) e index.html. Se descarga en segundo plano
     y se usa en el siguiente arranque, para no cortar la partida en curso. */
  int versionBase() { try { return Integer.parseInt(leer(getAssets().open("version.txt")).trim()); } catch (Exception e) { return 0; } }
  String urlActualizacion() { try { String u = leer(getAssets().open("update-url.txt")).trim(); return u.endsWith("/") ? u : (u.length() > 0 ? u + "/" : ""); } catch (Exception e) { return ""; } }
  String leer(InputStream in) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); in.close(); return o.toString("UTF-8"); }
  String paginaActual() {
    SharedPreferences sp = getSharedPreferences("upd", MODE_PRIVATE);
    File f = new File(getFilesDir(), "www/index.html");
    if (f.exists() && sp.getInt("v", 0) > versionBase()) return "file://" + f.getAbsolutePath();
    return "file:///android_asset/www/index.html";
  }
  void buscarActualizacion() {
    final String base = urlActualizacion();
    new Thread(new Runnable() { public void run() {
      boolean nueva = false;
      try {
        SharedPreferences sp = getSharedPreferences("upd", MODE_PRIVATE);
        int actual = Math.max(sp.getInt("v", 0), versionBase());
        String j = leer(abrir(base + "version.json?t=" + System.currentTimeMillis())); int v = Integer.parseInt(j.replaceAll("[^0-9]", "").trim());
        if (v > actual) {
          File dir = new File(getFilesDir(), "www"); dir.mkdirs(); File tmp = new File(dir, "index.tmp");
          InputStream in = abrir(base + "index.html?t=" + System.currentTimeMillis()); FileOutputStream o = new FileOutputStream(tmp); byte[] b = new byte[16384]; int n; long tot = 0;
          while ((n = in.read(b)) > 0) { o.write(b, 0, n); tot += n; } o.close(); in.close();
          if (tot > 100000) { File f = new File(dir, "index.html"); f.delete(); tmp.renameTo(f); sp.edit().putInt("v", v).commit(); nueva = true; } else tmp.delete();
        }
      } catch (Exception e) { /* sin conexión: se abre la versión que hay */ }
      final boolean n2 = nueva;
      runOnUiThread(new Runnable() { public void run() { web.loadUrl(paginaActual()); if (n2) Toast.makeText(Main.this, "Valletrópolis actualizado", Toast.LENGTH_SHORT).show(); } });
    } }).start();
  }
  InputStream abrir(String u) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(5000); c.setReadTimeout(20000); c.setUseCaches(false); return c.getInputStream(); }

  @JavascriptInterface public void guardar(String nombre, String b64) {
    try {
      File d = getExternalFilesDir(null); if (d == null) d = getFilesDir();
      File f = new File(d, nombre.replaceAll("[^A-Za-z0-9._-]", "_"));
      FileOutputStream o = new FileOutputStream(f); o.write(Base64.decode(b64, Base64.DEFAULT)); o.close();
      final String m = "Guardado en " + f.getAbsolutePath();
      runOnUiThread(new Runnable() { public void run() { Toast.makeText(Main.this, m, Toast.LENGTH_LONG).show(); } });
    } catch (Exception e) {
      final String m = "No se pudo guardar: " + e.getMessage();
      runOnUiThread(new Runnable() { public void run() { Toast.makeText(Main.this, m, Toast.LENGTH_LONG).show(); } });
    }
  }

  @Override protected void onActivityResult(int rq, int rs, Intent i) {
    if (rq == 1 && cb != null) { cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(rs, i)); cb = null; }
  }
  @Override public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    if (f) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  /* Botones laterales del ratón (y botón Atrás del sistema): Android los entrega como teclas BACK / FORWARD.
     Atrás = Esc (cancelar), Adelante = deshacer. */
  void js(String code) { if (web != null) web.evaluateJavascript(code, null); }
  @Override public void onBackPressed() { js("window.vallesolEsc&&window.vallesolEsc()"); }
  @Override public boolean onKeyDown(int k, android.view.KeyEvent e) {
    if (k == android.view.KeyEvent.KEYCODE_FORWARD) { js("window.vallesolDeshacer&&window.vallesolDeshacer()"); return true; }
    return super.onKeyDown(k, e);
  }
  @Override public boolean onKeyUp(int k, android.view.KeyEvent e) { if (k == android.view.KeyEvent.KEYCODE_FORWARD) return true; return super.onKeyUp(k, e); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
}
