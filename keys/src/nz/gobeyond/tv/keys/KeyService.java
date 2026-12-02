package nz.gobeyond.tv.keys;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.util.Log;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

import nz.gobeyond.tv.RemoteKeyCodes;

/**
 * Sees the remote's keys before any app does, so the app buttons work from inside Netflix, Disney and the rest. The
 * system waits for it on every key (up to half a second), so it does next to nothing: any other key goes straight on.
 */
public class KeyService extends AccessibilityService {
    @Override protected boolean onKeyEvent(KeyEvent e) {
        int keyCode = RemoteKeyCodes.of(e);
        if (keyCode == 0) return false;
        String pkg = Choices.app(this, keyCode);
        if (pkg.isEmpty()) return false;   // "Nothing": the key goes on as if we weren't here
        Intent intent = launchIntent(getPackageManager(), pkg);
        // Not on this TV: the key goes on to the TV, as if we weren't here, rather than doing nothing.
        if (intent == null) return false;
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
            try {
                startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (RuntimeException ex) {
                Log.w("BeyondTV", "remote key: " + ex.getClass().getSimpleName());
            }
        }
        return true;
    }

    private static Intent launchIntent(PackageManager pm, String pkg) {
        Intent intent = pm.getLeanbackLaunchIntentForPackage(pkg);
        return intent != null ? intent : pm.getLaunchIntentForPackage(pkg);
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) {}

    @Override public void onInterrupt() {}
}
