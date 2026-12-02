package nz.gobeyond.tv;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Beyond TV Remote Buttons (ADR 0084): the remote's app buttons from inside any app need an accessibility service that
 * filters those keys, and Play Protect blocks any sideloaded app that has one ("App blocked to protect your device").
 * So the filter lives in a small app of its own (`keys/`, built into our assets by build.sh, signed with our key).
 * HomeMode installs it through the TV's own ADB (which Play Protect lets through) when the TV is in Beyond TV mode on
 * a brand whose buttons we know, and Original uninstalls it. Beyond TV sends it what each button opens.
 */
final class RemoteButtons {
    private RemoteButtons() {}

    static final String PKG = "nz.gobeyond.tv.keys";
    /** Its key filter, as it goes in the TV's list of enabled accessibility services. */
    static final String SERVICE = PKG + "/" + PKG + ".KeyService";
    /** Where the filter was before ADR 0084: taken out of the list wherever it is still there. */
    static final String OLD_SERVICE = "nz.gobeyond.tv/nz.gobeyond.tv.RemoteKeyService";
    private static final String ASSET = "remote-buttons.apk";

    /** Its version on this TV, or -1 when it isn't installed. */
    static long installed(Context c) {
        try {
            return Updater.versionCode(c.getPackageManager().getPackageInfo(PKG, 0));
        } catch (PackageManager.NameNotFoundException e) {
            return -1;
        }
    }

    private static long ours(Context c) {
        try {
            PackageInfo me = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Updater.versionCode(me);
        } catch (PackageManager.NameNotFoundException e) {
            return 0;
        }
    }

    /** Installs it, or updates it to the copy that came with this version of Beyond TV (both carry the same number). */
    static void install(Context c, Adb adb) throws IOException {
        // Google Play: an app from Play may not install other apps, and the Play build doesn't carry it (ADR 0094).
        if (Config.PLAY) return;
        if (installed(c) >= ours(c)) return;
        File d = c.getExternalFilesDir(null);
        if (d == null || (!d.isDirectory() && !d.mkdirs())) throw new IOException("no shared folder for the install");
        // The shell can read our folder on shared storage, never our private one. Fixed path, no spaces.
        File copy = new File(d, "BeyondTV-remote-buttons.apk");
        try {
            try (InputStream in = c.getAssets().open(ASSET); OutputStream out = new FileOutputStream(copy)) {
                byte[] buf = new byte[16 * 1024];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            }
            String out = adb.shell("pm install -r " + copy.getAbsolutePath()).trim();
            if (!out.contains("Success")) throw new IOException("Remote Buttons install: " + (out.isEmpty() ? "no answer" : out));
            AppLog.w("remote buttons app installed");
        } finally {
            //noinspection ResultOfMethodCallIgnored
            copy.delete();
        }
    }

    /** Takes it off the TV again (Original). Ours, not a system app, so it is uninstalled rather than turned off. */
    static void uninstall(Context c, Adb adb) throws IOException {
        if (installed(c) < 0) return;
        String out = adb.shell("pm uninstall " + PKG).trim();
        AppLog.w("remote buttons app " + (out.contains("Success") ? "uninstalled" : "left: " + out));
    }

    /** Sends it what each button opens. Its receiver takes this only from an app signed with our key. */
    static void push(Context c) {
        if (installed(c) < 0) return;
        Intent intent = new Intent(PKG + ".SET").setPackage(PKG).putExtra("keys", Prefs.keysText())
                .addFlags(Intent.FLAG_INCLUDE_STOPPED_PACKAGES);
        try {
            c.sendBroadcast(intent);   // to our own package only; its receiver checks we hold the permission
        } catch (RuntimeException e) {
            AppLog.w("remote buttons: " + e.getClass().getSimpleName());
        }
    }
}
