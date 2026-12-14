package nz.gobeyond.tv;

import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Beyond TV's web views keep every link to themselves (ADR 0109). With no client, Android hands a page's link to
 * another app: YouTube's player could open the YouTube app, any page the TV's browser. Lock.keepIn has the rule.
 */
final class SafeWeb extends WebViewClient {
    @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
        if (r == null || r.getUrl() == null) return true;
        if (Lock.keepIn(r.getUrl().toString(), r.isForMainFrame(), r.isRedirect())) return false;
        AppLog.w("web: kept a link from opening outside");
        return true;   // handled: nothing opens, the page stays where it was
    }
}
