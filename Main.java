package com.wazeer.hr.preview;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.net.Uri;
import java.io.*;
public final class Main extends Activity {
 private WebView web;
 protected void onCreate(Bundle state){
 super.onCreate(state);
 getWindow().setStatusBarColor(0xff241465);
 web=new WebView(this);
 WebSettings s=web.getSettings();
 s.setJavaScriptEnabled(true);
 s.setDomStorageEnabled(true);
 s.setAllowFileAccess(false);
 s.setAllowContentAccess(false);
 s.setCacheMode(WebSettings.LOAD_NO_CACHE);
 web.setWebChromeClient(new WebChromeClient());
 web.setWebViewClient(new WebViewClient(){
 public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){return true;}
 public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request){
 Uri u=request.getUrl();
 String path=u.getPath();
 if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&path!=null&&!path.contains("..")){
 String name=path.equals("/")?"index.html":path.substring(1);
 String mime=name.endsWith(".html")?"text/html":name.endsWith(".js")?"application/javascript":name.endsWith(".ttf")?"font/ttf":name.endsWith(".png")?"image/png":name.endsWith(".jpg")?"image/jpeg":"application/octet-stream";
 try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(name));}catch(IOException e){}
 }
 return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
 }
 });
 setContentView(web);
 web.loadUrl("https://appassets.androidplatform.net/");
 }
 protected void onDestroy(){web.destroy();super.onDestroy();}
}
