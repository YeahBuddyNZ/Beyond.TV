package nz.gobeyond.tv;

import android.app.AppOpsManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.Process;
import android.os.SystemClock;

/**
 * Settings for grown-ups (ADR 0098). Beyond TV's own ways to settings ask for the PIN before they open (HomeView,
 * SettingsActivity, WhoActivity). This foreground service in :home catches the rest: the remote's Settings button, the
 * TV's quick panel, a voice ask, the TV's settings or original home screen opened from All Apps. While the lock applies
 * and Beyond TV is the home screen, it looks each second at which app just came to the front (Android's usage events,
 * allowed once through the TV's own ADB, never asking) and puts the grown-up PIN over a way out. Back from the PIN
 * goes to the home screen. Lock has the rules; nothing here leaves the TV.
 */
public class SettingsGuard extends Service {
    private static final String CHANNEL = "settings-lock";
    private static final long TICK_MS = 1_000, ASLEEP_MS = 5_000, LOOK_BACK_MS = 5_000;

    /** When the PIN last opened settings (elapsed time, this :home process). 0: locked. */
    private static volatile long openedAt;
    /** The PIN screen is up for a way out: don't stack another. */
    static volatile boolean asking;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private long lookedAt, shownAt, modeAt;
    private boolean beyond;
    private String home = "";
    private boolean allowAsked;
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            long next;
            try {
                next = step();
            } catch (Throwable t) {
                AppLog.w("settings lock: " + t);
                next = ASLEEP_MS;
            }
            if (next < 0) {
                stopSelf();
                return;
            }
            handler.postDelayed(this, next);
        }
    };

    // MARK: - The lock

    /** The PIN was just typed: settings stay open for ten minutes. */
    static void open() { openedAt = SystemClock.elapsedRealtime(); }

    /** Somebody else is watching now: locked again. */
    static void close() { openedAt = 0; }

    /** Must the grown-up PIN come before settings and the TV's other ways out? */
    static boolean locked(Context c) {
        return Lock.locked(People.hasPin(c), People.kid(c), openedAt, SystemClock.elapsedRealtime());
    }

    /** Leaving the home screen: keeps watch while the lock applies. Safe to call often. */
    static void start(Context c) {
        try {
            c.startForegroundService(new Intent(c, SettingsGuard.class));
        } catch (Throwable t) {
            AppLog.w("settings lock: couldn't start: " + t);
        }
    }

    // MARK: - Keeping watch

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        startForeground(3, notification());
        handler.removeCallbacks(tick);
        if (lookedAt == 0) lookedAt = System.currentTimeMillis() - LOOK_BACK_MS;
        modeAt = 0;
        handler.post(tick);
        return START_STICKY;
    }

    private Notification notification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Settings lock", NotificationManager.IMPORTANCE_MIN);
        ch.setShowBadge(false);
        ch.setSound(null, null);
        nm.createNotificationChannel(ch);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(getApplicationInfo().icon)
                .setContentTitle("Beyond™ TV")
                .setContentText(Ui.tr("Configurações só para adultos", "Settings for grown-ups only", "Ajustes solo para adultos"))
                .setOngoing(true)
                .build();
    }

    /** One look. Returns how long until the next, or -1 when there's nothing left to guard. */
    private long step() {
        long now = System.currentTimeMillis();
        // Original mode gives the TV back as it was: nothing of ours stands in the way there.
        if (now - modeAt > 30_000) {
            modeAt = now;
            beyond = HomeMode.beyondMode(this);
            home = HomeMode.originalHomePackage(this);
            if (beyond) allowUsage();
        }
        if (!beyond) return -1;
        PowerManager pm = getSystemService(PowerManager.class);
        if (pm != null && !pm.isInteractive()) {
            lookedAt = now;
            return ASLEEP_MS;
        }
        String front = front(now);
        lookedAt = now;
        if (front == null || asking) return TICK_MS;
        if (!Lock.wayOut(front, getPackageName(), home)) {
            notTheirs(front);
            return TICK_MS;
        }
        if (!locked(this)) return TICK_MS;
        if (SystemClock.elapsedRealtime() - shownAt < 2_000) return TICK_MS;
        // Switched to Original a moment ago: its home screen coming up is no way out.
        if (!HomeMode.beyondMode(this)) {
            beyond = false;
            return -1;
        }
        shownAt = SystemClock.elapsedRealtime();
        AppLog.w("settings lock: asked for the PIN over the TV's settings");
        try {
            WhoActivity.guardOver(this, front);
        } catch (Throwable t) {
            AppLog.w("settings lock: couldn't show the PIN: " + t);
        }
        return TICK_MS;
    }

    private java.util.Set<String> apps = new java.util.HashSet<>();
    private long appsAt;

    /**
     * A kid's apps (ADR 0100): an app they don't have, opened some way the home screen never saw (a voice ask, a cast,
     * a link from another app), goes back to the home screen with a kind word. Only TV apps a person opens count: never
     * the TV's tuner, its system parts, the voice search itself or Beyond TV.
     */
    private void notTheirs(String front) {
        // A kid's profile, or Family before anybody has been picked since the TV came on (ADR 0100).
        boolean locked = People.familyLocked(this);
        if (!locked && (!People.kid(this) || People.together(this))) return;
        long now = SystemClock.elapsedRealtime();
        if (now - appsAt > 60_000) {
            appsAt = now;
            java.util.Set<String> fresh = new java.util.HashSet<>();
            for (String[] a : HomeApps.launchable(this)) fresh.add(a[0]);
            fresh.removeAll(java.util.Arrays.asList(HomeApps.LIVE_TV_APPS));
            fresh.remove(getPackageName());
            apps = fresh;
        }
        if (!apps.contains(front) || (!locked && People.allowed(this, front))) return;
        if (now - shownAt < 2_000) return;
        shownAt = now;
        AppLog.w("kid's apps: sent an app they don't have back home");
        try {
            startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            android.widget.Toast.makeText(this, Ui.tr("Peça a um adulto para liberar este app.", "Ask a grown-up to turn this app on for you.",
                    "Pide a un adulto que active esta app."), android.widget.Toast.LENGTH_LONG).show();
        } catch (Throwable t) {
            AppLog.w("kid's apps: couldn't go home: " + t);
        }
    }

    /** The app that came to the front most recently since the last look, or null if none did. */
    private String front(long now) {
        UsageStatsManager usage = getSystemService(UsageStatsManager.class);
        if (usage == null) return null;
        UsageEvents events = usage.queryEvents(lookedAt - 500, now);
        if (events == null) return null;
        UsageEvents.Event e = new UsageEvents.Event();
        String last = null;
        while (events.hasNextEvent()) {
            events.getNextEvent(e);
            if (e.getEventType() == UsageEvents.Event.MOVE_TO_FOREGROUND) last = e.getPackageName();
        }
        return last;
    }

    /**
     * Can the guard see which app is in front, and step in over it? Without both, a kid's lock covers only Beyond TV's
     * own screens: the remote's YouTube button, a voice ask or a cast open anything (ADR 0109).
     */
    static boolean canWatch(Context c) {
        AppOpsManager ops = c.getSystemService(AppOpsManager.class);
        boolean usage = ops != null && ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName()) == AppOpsManager.MODE_ALLOWED;
        return usage && (Build.VERSION.SDK_INT < 29 || android.provider.Settings.canDrawOverlays(c));
    }

    /** The two appops the guard needs, for whoever has an ADB shell on the TV (the switch, the installer: ADR 0109). */
    static void allow(Adb adb, String pkg) throws java.io.IOException {
        adb.shell("appops set " + pkg + " GET_USAGE_STATS allow");
        adb.shell("appops set " + pkg + " SYSTEM_ALERT_WINDOW allow");
    }

    /**
     * Seeing which app is in front needs Android's usage access, and the PIN over another app needs "display over
     * other apps" from 10 up. The TV's own ADB allows both, once, never asking (its key was allowed for the switch).
     */
    private void allowUsage() {
        if (allowAsked) return;
        AppOpsManager ops = getSystemService(AppOpsManager.class);
        boolean usage = ops != null && ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), getPackageName()) == AppOpsManager.MODE_ALLOWED;
        boolean over = Build.VERSION.SDK_INT < 29 || android.provider.Settings.canDrawOverlays(this);
        if (usage && over) return;
        allowAsked = true;
        final Context app = getApplicationContext();
        new Thread(() -> {
            try (Adb adb = Adb.connect(app, 0, null)) {
                if (!usage) adb.shell("appops set " + app.getPackageName() + " GET_USAGE_STATS allow");
                if (!over) adb.shell("appops set " + app.getPackageName() + " SYSTEM_ALERT_WINDOW allow");
            } catch (Throwable t) {
                AppLog.w("settings lock: couldn't allow usage access: " + t.getMessage());
                // Worth knowing about across TVs: the kids' lock is blind here until a computer allows it (ADR 0109).
                Checkin.error(app, "kids lock", "can't see other apps: " + t.getMessage());
            }
        }, "settings-lock-allow").start();
    }

    @Override public void onDestroy() {
        handler.removeCallbacks(tick);
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
