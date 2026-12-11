package ionic.tabletracker;

import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.ImageView;

import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final long MIN_SPLASH_MS = 700;

    private final long splashCreatedAt = SystemClock.uptimeMillis();
    private ImageView splashView;
    private boolean splashRemoving = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // The WebView needs a moment before the HTML splash is painted. Cover it
        // with the same artwork natively so no partial or blank frame is seen.
        ViewGroup root = findViewById(android.R.id.content);
        splashView = new ImageView(this);
        splashView.setImageResource(R.drawable.splash);
        splashView.setScaleType(ImageView.ScaleType.CENTER_CROP);
        splashView.setBackgroundColor(Color.parseColor("#06070A"));
        root.addView(splashView, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        splashView.postDelayed(this::removeSplash, 8000);

        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.addJavascriptInterface(new SplashBridge(), "TableTrackNative");
        }
    }

    private void removeSplash() {
        if (splashView == null || splashRemoving) {
            return;
        }

        splashRemoving = true;
        long elapsed = SystemClock.uptimeMillis() - splashCreatedAt;
        long delay = Math.max(0, MIN_SPLASH_MS - elapsed);
        splashView.postDelayed(this::fadeSplash, delay);
    }

    private void fadeSplash() {
        if (splashView == null) {
            return;
        }

        ImageView view = splashView;
        splashView = null;
        view.animate().alpha(0f).setDuration(250).withEndAction(() -> {
            ViewParent parent = view.getParent();
            if (parent instanceof ViewGroup) {
                ((ViewGroup) parent).removeView(view);
            }
        }).start();
    }

    private class SplashBridge {

        @JavascriptInterface
        public void ready() {
            runOnUiThread(MainActivity.this::removeSplash);
        }
    }
}
