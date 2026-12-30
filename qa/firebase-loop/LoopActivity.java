package com.sunantongsan.duckclans.physicalqa;
import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.*;
import android.net.Uri;
import android.util.Log;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
public class LoopActivity extends Activity {
 private WebView web; private boolean done=false;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private String mime(String p){
  p=p.toLowerCase(Locale.ROOT);
  if(p.endsWith(".html"))return "text/html";if(p.endsWith(".js"))return "application/javascript";
  if(p.endsWith(".css"))return "text/css";if(p.endsWith(".json"))return "application/json";
  if(p.endsWith(".webp"))return "image/webp";if(p.endsWith(".png"))return "image/png";
  if(p.endsWith(".svg"))return "image/svg+xml";if(p.endsWith(".jpg")||p.endsWith(".jpeg"))return "image/jpeg";
  if(p.endsWith(".mp3"))return "audio/mpeg";if(p.endsWith(".ogg"))return "audio/ogg";
  if(p.endsWith(".woff2"))return "font/woff2";if(p.endsWith(".wasm"))return "application/wasm";return "application/octet-stream";
 }
 private WebResourceResponse denied(){return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}
 private boolean local(Uri u){return "http".equals(u.getScheme())&&"127.0.0.1".equals(u.getHost())&&u.getPort()==8765;}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);getWindow().getDecorView().setSystemUiVisibility(5894);
  int scenario=getIntent().getIntExtra("scenario",1);if(scenario==0)scenario=1;
  final int n=scenario;
  web=new WebView(this);web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
  web.addJavascriptInterface(new Object(){@JavascriptInterface public void complete(String s){handler.post(()->finishReport(s));}},"TestLabResult");
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !local(r.getUrl());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    Uri u=r.getUrl();if(!local(u))return denied();String p=u.getPath();if(p==null||p.equals("/"))p="/index.html";
    if(p.contains("..")||p.contains("\\"))return denied();
    try{return new WebResourceResponse(mime(p),mime(p).startsWith("text/")||p.endsWith(".js")||p.endsWith(".json")?"UTF-8":null,getAssets().open("game"+p));}
    catch(IOException e){return denied();}
   }
  });
  setContentView(web);WebStorage.getInstance().deleteAllData();CookieManager.getInstance().removeAllCookies(v->web.loadUrl("http://127.0.0.1:8765/?scenario="+n));
  handler.postDelayed(()->finishReport("{\"passed\":false,\"failure\":\"QA timeout\"}"),540000);
 }
 private void finishReport(String s){
  if(done)return;done=true;
  Log.i("DuckPhysicalQA",s.length()>1000?s.substring(0,1000):s);
  try{
   try(OutputStream os=openFileOutput("last-report.json",MODE_PRIVATE)){os.write(s.getBytes(StandardCharsets.UTF_8));}
   Uri uri=getIntent().getData();if(uri!=null){try(OutputStream os=getContentResolver().openOutputStream(uri,"w")){if(os==null)throw new IOException("No result stream");os.write(s.getBytes(StandardCharsets.UTF_8));}}
  }catch(Exception e){Log.e("DuckPhysicalQA","Result output failed",e);throw new RuntimeException(e);}
  handler.postDelayed(()->finish(),1500);
 }
}
