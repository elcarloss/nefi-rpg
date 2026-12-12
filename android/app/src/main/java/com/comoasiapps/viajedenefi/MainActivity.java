package com.comoasiapps.viajedenefi;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

/**
 * La pantalla del juego: un WebView que carga los archivos que van dentro del APK.
 *
 * Los archivos se sirven desde un origen https propio (appassets.androidplatform.net)
 * en vez de file://, para que los módulos de JavaScript y la carga de los modelos
 * funcionen igual que en un servidor web. No se usa internet: todas las peticiones
 * se atienden desde los archivos del APK.
 */
public class MainActivity extends Activity {

    private static final String DOMINIO = "appassets.androidplatform.net";
    private static final String INICIO = "https://" + DOMINIO + "/index.html";

    /** Qué hace el botón de atrás, según el momento del juego en que se esté. */
    private static final String ACCION_ATRAS =
            "(function(){var g=window.__juego,m=g&&g.modo;" +
            "function primero(id){var b=document.querySelector(id+' button');if(b){b.click();return true;}return false;}" +
            "if(m==='titulo')return 'salir';" +
            "if(m==='pausa')return primero('#menu-acciones')?'ok':'nada';" +
            "if(m==='diario'){var c=document.getElementById('diario-cerrar');if(c){c.click();return 'ok';}return 'nada';}" +
            "if(m==='jugando'){window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true}));return 'ok';}" +
            "return 'nada';})()";

    private WebView webView;
    private OnBackInvokedCallback callbackAtras;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        pantallaCompleta();

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF0D0A07);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);

        WebSettings ajustes = webView.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true); // las partidas guardadas
        ajustes.setAllowFileAccess(false);
        ajustes.setAllowContentAccess(false);
        ajustes.setGeolocationEnabled(false);
        ajustes.setSupportZoom(false);
        ajustes.setBuiltInZoomControls(false);
        ajustes.setDisplayZoomControls(false);
        ajustes.setTextZoom(100);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest peticion) {
                return servir(peticion.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest peticion) {
                // Solo se navega dentro del juego: nada debe sacar al jugador de la app.
                return !DOMINIO.equals(peticion.getUrl().getHost());
            }
        });

        // Desde Android 13 el botón de atrás se puede atender con un callback; en
        // Android 16, con la app apuntando a la API 36, es la única forma de hacerlo.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            callbackAtras = this::atras;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, callbackAtras);
        }

        webView.loadUrl(INICIO);
    }

    /** Devuelve el archivo del APK que corresponde a la URL. */
    private WebResourceResponse servir(Uri url) {
        if (!"https".equals(url.getScheme()) || !DOMINIO.equals(url.getHost())) return null;
        String ruta = url.getPath() == null ? "" : url.getPath();
        // El juego avisa al servidor de las visitas; aquí no hay servidor y se le responde que sí.
        if ("/api/visita".equals(ruta) || "/api/borrar".equals(ruta)) {
            return respuesta("text/plain", "utf-8", 204, "No Content");
        }
        if (ruta.startsWith("/")) ruta = ruta.substring(1);
        if (ruta.isEmpty()) ruta = "index.html";
        if (ruta.contains("..")) return respuesta("text/plain", "utf-8", 404, "Not Found");
        String tipo = tipoDe(ruta);
        try {
            InputStream flujo = getAssets().open("www/" + ruta, AssetManager.ACCESS_STREAMING);
            return new WebResourceResponse(tipo, codificacionDe(tipo), flujo);
        } catch (IOException e) {
            return respuesta("text/plain", "utf-8", 404, "Not Found");
        }
    }

    private static WebResourceResponse respuesta(String tipo, String codificacion, int codigo, String motivo) {
        return new WebResourceResponse(
                tipo, codificacion, codigo, motivo, Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String tipoDe(String ruta) {
        String nombre = ruta.toLowerCase(Locale.ROOT);
        if (nombre.endsWith(".html")) return "text/html";
        if (nombre.endsWith(".js") || nombre.endsWith(".mjs")) return "text/javascript";
        if (nombre.endsWith(".css")) return "text/css";
        if (nombre.endsWith(".json")) return "application/json";
        if (nombre.endsWith(".glb")) return "model/gltf-binary";
        if (nombre.endsWith(".png")) return "image/png";
        if (nombre.endsWith(".svg")) return "image/svg+xml";
        if (nombre.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    private static String codificacionDe(String tipo) {
        return tipo.startsWith("text/") || tipo.equals("application/json") ? "utf-8" : null;
    }

    /** A pantalla completa, sin barras de estado ni de navegación. */
    @SuppressWarnings("deprecation")
    private void pantallaCompleta() {
        Window ventana = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            ventana.setDecorFitsSystemWindows(false);
            WindowInsetsController controlador = ventana.getInsetsController();
            if (controlador != null) {
                controlador.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controlador.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            ventana.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean tieneFoco) {
        super.onWindowFocusChanged(tieneFoco);
        if (tieneFoco) pantallaCompleta();
    }

    /** El botón de atrás: abre el menú, lo cierra, o sale desde el título. */
    private void atras() {
        if (webView == null) return;
        webView.evaluateJavascript(ACCION_ATRAS, valor -> {
            if ("\"salir\"".equals(valor)) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        atras();
    }

    private void javascript(String codigo) {
        if (webView != null) webView.evaluateJavascript(codigo, null);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView == null) return;
        // El juego detiene el sonido y se queda congelado mientras la app no se ve.
        javascript("window.__juegoApi&&window.__juegoApi.audio&&window.__juegoApi.audio.suspender()");
        webView.onPause();
        webView.pauseTimers();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView == null) return;
        webView.resumeTimers();
        webView.onResume();
        javascript("window.__juegoApi&&window.__juegoApi.audio&&window.__juegoApi.audio.reanudar()");
    }

    @Override
    protected void onDestroy() {
        if (callbackAtras != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(callbackAtras);
        }
        if (webView != null) {
            webView.resumeTimers();
            webView.destroy();
        }
        super.onDestroy();
    }
}
