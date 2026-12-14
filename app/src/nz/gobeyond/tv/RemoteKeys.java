package nz.gobeyond.tv;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.view.KeyEvent;

/**
 * The remote's app buttons on TCL TVs. The stock home screen opens the apps for Netflix, YouTube and Prime (and TCL
 * Channel); with it off, the keys still arrive, so we open the app the person picked (Settings > Remote Buttons).
 * Disney and Globoplay are opened by the system itself, so they are not listed. The YouTube button (BUTTON_3) never
 * reaches an app's window; only the key filter in the Remote Buttons app (RemoteButtons, ADR 0084) sees it. This class
 * answers the keys while the home screen itself is in front.
 * On Vestel TVs and Formovie (Xiaomi) projectors only the Netflix button is ours: the system opens Netflix itself (a
 * global key, after the filter).
 * On KTC TVs (NextStar) only the Tabii button is ours, a global key too: the TV's hot-key receiver opens Tabii with it.
 * On Sony TVs, the six app buttons are global keys for Sony's own receiver; the filter sees them first, the same way.
 */
final class RemoteKeys {
    private RemoteKeys() {}

    static final boolean TCL = RemoteKeyCodes.TCL, VESTEL = RemoteKeyCodes.VESTEL, KTC = RemoteKeyCodes.KTC,
            SONY = RemoteKeyCodes.SONY, FORMOVIE = RemoteKeyCodes.FORMOVIE, STEM_NETFLIX = RemoteKeyCodes.STEM_NETFLIX;

    static boolean supported() {
        return RemoteKeyCodes.supported();
    }

    /** Opens the app for this key on its first press. True if the key is ours and in use (it is then consumed). */
    static boolean onKey(Context c, KeyEvent e) {
        int keyCode = RemoteKeyCodes.of(e);
        if (keyCode == 0) return false;
        String pkg = Prefs.keyApp(keyCode);
        if (pkg.isEmpty()) return false;   // "Nothing": the key goes on as if we weren't here
        Intent intent = launchIntent(c.getPackageManager(), pkg);
        // Not on this TV: the key goes on to the TV, as if we weren't here, rather than doing nothing.
        if (intent == null) return false;
        // A kid's profile: the button opens only an app on their home screen, and is used up either way, so the TV
        // doesn't open it instead (ADR 0109).
        if (!People.mayOpen(c, pkg)) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) android.widget.Toast.makeText(c, Ui.tr("Peça a um adulto para liberar este app.",
                    "Ask a grown-up to turn this app on for you.", "Pide a un adulto que active esta app."), android.widget.Toast.LENGTH_LONG).show();
            return true;
        }
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
            AppLog.here("remote key " + e.getKeyCode() + " -> " + pkg);
            try {
                c.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (RuntimeException ex) {
                AppLog.w("remote key: " + ex.getClass().getSimpleName());
            }
        }
        return true;
    }

    /** The app's TV launcher, or its plain one (kept here, not in HomeApps, so the key process stays small). */
    private static Intent launchIntent(PackageManager pm, String pkg) {
        Intent intent = pm.getLeanbackLaunchIntentForPackage(pkg);
        return intent != null ? intent : pm.getLaunchIntentForPackage(pkg);
    }
}
