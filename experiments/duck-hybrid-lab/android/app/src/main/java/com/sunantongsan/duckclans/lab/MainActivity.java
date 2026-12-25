package com.sunantongsan.duckclans.lab;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebChromeClient;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private WebView web;
    private static final String HOST = "duck-lab.local";
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(
           View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
           View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
           View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        web=new WebView(this); setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
          @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {return !HOST.equals(r.getUrl().getHost());}
          @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
            if(!HOST.equals(r.getUrl().getHost()))return error(403,"Offline lab");
            String p=r.getUrl().getPath();
            if(p==null||p.equals("/"))p="/index.html";
            if(p.contains(".."))return error(403,"Invalid path");
            p=p.substring(1);
            try{
              String mime=p.endsWith(".html")?"text/html":p.endsWith(".js")?"text/javascript":p.endsWith(".json")?"application/json":p.endsWith(".webp")?"image/webp":p.endsWith(".png")?"image/png":p.endsWith(".glb")?"model/gltf-binary":p.endsWith(".css")?"text/css":"application/octet-stream";
              InputStream in=getAssets().open(p);
              Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");
              return new WebResourceResponse(mime,mime.startsWith("text/")||mime.equals("application/json")?"UTF-8":null,200,"OK",headers,in);
            }catch(Exception e){return error(404,"Missing asset");}
          }
        });
        web.loadUrl("https://duck-lab.local/index.html");
    }
    private static WebResourceResponse error(int status,String message){
        return new WebResourceResponse("text/plain","UTF-8",status,message,new HashMap<>(),new ByteArrayInputStream(message.getBytes(StandardCharsets.UTF_8)));
    }
    @Override protected void onPause(){super.onPause();if(web!=null)web.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
