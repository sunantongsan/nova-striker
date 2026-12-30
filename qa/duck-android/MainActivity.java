package com.sunantongsan.duckclans.qa;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.net.Uri;
import java.io.ByteArrayInputStream;
public class MainActivity extends Activity {
 public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().getDecorView().setSystemUiVisibility(5894);
  WebView w=new WebView(this);WebView.setWebContentsDebuggingEnabled(true);
  w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);
  w.getSettings().setAllowFileAccess(false);w.getSettings().setAllowContentAccess(false);
  w.setWebViewClient(new WebViewClient(){
   boolean local(Uri u){return "http".equals(u.getScheme())&&"127.0.0.1".equals(u.getHost())&&(u.getPort()==8765||u.getPort()==8766);}
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !local(r.getUrl());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return local(r.getUrl())?null:new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}
  });
  setContentView(w);w.loadUrl("http://127.0.0.1:8765/");
 }
}
