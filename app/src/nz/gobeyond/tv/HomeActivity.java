package nz.gobeyond.tv;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * The Beyond TV home screen (Android's "Home" role in Beyond TV mode). It runs in the :home process: if it crashes,
 * the safety net in the main process keeps working. On the 3rd crash within 5 min, the Watchdog gives the home screen
 * back to the TV's original one.
 */
public class HomeActivity extends Activity implements Family.Screen {
    private HomeView home;
    private View message;   // Beyond Family's message over the home screen, while it shows
    private static final long ASK_AGAIN_AFTER = 4 * 3600_000L;
    private int prefsVersion = Prefs.version;   // settings changed while we were away: start over
    // The TV started or woke: ask who's watching. Static, so the home screen drawing itself again after a new
    // profile is picked (recreate) doesn't count as the TV coming on and ask all over again.
    private static boolean justOn = true;
    private long pressedAt = android.os.SystemClock.elapsedRealtime();   // the last key, for the screensaver

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Watchdog.install(this);
        if (Watchdog.crashedTooOften(this)) {
            // Don't try to draw again: only show a notice while the main process restores the original home screen.
            HomeMode.requestRevertHome(this);
            TextView t = new TextView(this);
            t.setText(Ui.tr("O Início do Beyond™ TV teve um problema.\nVoltando para o Início original da TV…",
                    "Beyond™ TV's home screen ran into a problem.\nGoing back to the TV's original home screen…"));
            t.setTextColor(Color.WHITE);
            t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
            t.setGravity(Gravity.CENTER);
            t.setBackgroundColor(Color.rgb(7, 11, 30));
            setContentView(t);
            return;
        }
        Ui.init(this);
        home = new HomeView(this);
        setContentView(home);
        // Waking from standby isn't a boot, so the boot notice never comes: look for an update then too.
        IntentFilter onOff = new IntentFilter(Intent.ACTION_SCREEN_ON);
        onOff.addAction(Intent.ACTION_SCREEN_OFF);   // standby: an update may go in by itself now (ADR 0102)
        registerReceiver(woke, onOff);
        getWindow().setBackgroundDrawable(null);
    }

    @Override protected void onResume() {
        super.onResume();
        if (prefsVersion != Prefs.version) {
            prefsVersion = Prefs.version;
            HomeData.get(this).settingsChanged();
            recreate();   // a new language or city: draw everything again
            return;
        }
        ScreenTimeService.homeInFront = true;
        if (home != null) {
            home.resume();
            Updater.homeShowing(this, true);
            Updater.maybeCheck(this);
            Updater.offer(this);
            Checkin.opened(this);
            Checkin.maybeSend(this);
            FamilyService.start(this);
            SiteLink.start(this);
            Family.screen = this;
            // The Morning board, first thing each morning (ADR 0069).
            TableActivity.maybeMorning(this);
            // Our week, on a Sunday evening (ADR 0077).
            TableActivity.maybeWeek(this);
            // Beyond Family changed who's here, or who's watching: draw again, as coming back from Settings does.
            Family.onChange = () -> {
                if (prefsVersion != Prefs.version) {
                    prefsVersion = Prefs.version;
                    recreate();
                } else if (home != null) {
                    home.notesChanged();
                }
            };
            // Who's watching? When there's more than one person: whenever the TV comes on, and after a long break.
            boolean on = justOn;
            justOn = false;
            int due = Tidy.takeDue(this);
            if (due != Tidy.NOT_DUE) {
                Tidy.openDue(this, due);   // the tidy-up alarm woke the TV, or sent it home
                return;
            }
            pressedAt = android.os.SystemClock.elapsedRealtime();
            handler.removeCallbacks(quiet);
            handler.postDelayed(quiet, 15_000);
            if (on) Chime.play();   // hello: the TV just came on
            if (on) home.startOnContinue();   // and opens on Continue: the last thing this person was watching (ADR 0058)
            // A new TV: Getting started first (ADR 0078), once.
            if (SetupActivity.due(this)) {
                SetupActivity.open(this);
                return;
            }
            // On Family with a PIN set, the TV coming on asks until somebody is picked (ADR 0100).
            if (on) People.lockFamily(this);
            if (People.count(this) > 1 && (on || People.familyLocked(this)
                    || System.currentTimeMillis() - People.chosenAt(this) > ASK_AGAIN_AFTER)) {
                People.asked(this);
                WhoActivity.open(this, null);
                return;
            }
            lockBlindNotice();
        }
    }

    @Override protected void onPause() {
        // Off to an app (or a game): a kid with a screen time limit is counted from here (ADR 0060).
        ScreenTimeService.homeInFront = false;
        ScreenTimeService.start(this);
        // Settings for grown-ups (ADR 0098): keeps watch for the remote's Settings button and the TV's other ways out.
        SettingsGuard.start(this);
        handler.removeCallbacks(quiet);
        notices.removeCallbacksAndMessages(null);
        if (Family.screen == this) Family.screen = null;
        Family.onChange = null;
        hideMessage();
        Updater.homeShowing(this, false);
        if (home != null) home.pause();
        super.onPause();
    }

    /** Home button pressed on the home screen: back to the entry state (focus on the first app, sheet closed). */
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (home != null) home.reset(true);
        // Home pressed by the tidy-up alarm while the home screen was already up.
        int due = home == null ? Tidy.NOT_DUE : Tidy.takeDue(this);
        if (due != Tidy.NOT_DUE) Tidy.openDue(this, due);
    }

    private final BroadcastReceiver woke = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent intent) {
            if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                Updater.screenOff(c);
                return;
            }
            Updater.onStart(c);
            justOn = true;
        }
    };

    @Override protected void onDestroy() {
        if (home != null) {
            home.destroy();
            try { unregisterReceiver(woke); } catch (IllegalArgumentException ignored) {}
        }
        super.onDestroy();
    }

    @Override public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (level >= TRIM_MEMORY_COMPLETE) Recs.get(this).trim();
    }

    /** Nobody has pressed anything for Prefs.saverAfter minutes: the screensaver. Only while the home screen shows. */
    private final Runnable quiet = new Runnable() {
        @Override public void run() {
            long idle = android.os.SystemClock.elapsedRealtime() - pressedAt;
            if (home != null && message == null && idle > Prefs.saverAfter() * 60_000L) {
                SaverActivity.open(HomeActivity.this);
                return;
            }
            handler.postDelayed(this, 15_000);
        }
    };

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        pressedAt = android.os.SystemClock.elapsedRealtime();
        // The first press puts a message away, as on LG and Samsung.
        if (message != null) {
            if (event.getAction() == KeyEvent.ACTION_DOWN) hideMessage();
            return true;
        }
        if (RemoteKeys.onKey(this, event)) return true;
        // The remote's search button, where the TV hands it to the home screen: Find, listening (ADR 0062).
        if (event.getKeyCode() == KeyEvent.KEYCODE_SEARCH) {
            if (event.getAction() == KeyEvent.ACTION_UP) AskActivity.find(this, true);
            return true;
        }
        if (home != null && home.onKey(event)) return true;
        return super.dispatchKeyEvent(event);
    }

    /** The remote's microphone on TVs that ask the app in front first: Find, listening (ADR 0062). */
    @Override public boolean onSearchRequested() {
        AskActivity.find(this, true);
        return true;
    }

    // MARK: - The kids' lock can't see other apps (ADR 0109)

    /**
     * Kids on this TV, and the guard can't see which app is in front (the TV's own ADB never allowed it): the kids'
     * lock only covers Beyond TV's own screens, so the remote's YouTube button or a voice ask open anything. A grown-up
     * hears so once a day, plainly, rather than finding out from a photo.
     */
    private void lockBlindNotice() {
        if (People.kid(this) || !HomeMode.beyondMode(this) || SettingsGuard.canWatch(this)) return;
        boolean kids = false;
        for (People.Person p : People.list(this)) kids |= p.kid;
        if (!kids) return;
        android.content.SharedPreferences sp = getSharedPreferences("people", MODE_PRIVATE);
        long now = System.currentTimeMillis();
        if (now - sp.getLong("blindToldAt", 0) < 24 * 60 * 60_000L) return;
        sp.edit().putLong("blindToldAt", now).apply();
        AppLog.w("kids lock: told a grown-up it can't see other apps");
        notices.postDelayed(() -> say(Ui.tr("O bloqueio das crianças ainda não vê outros apps nesta TV: o botão do YouTube e a voz ainda abrem tudo. Peça à Beyond para terminar a configuração.",
                "The kids' lock can't see other apps on this TV yet, so the remote's YouTube button and voice search still open anything. Ask Beyond to finish setting it up.",
                "El bloqueo de los niños aún no ve otras apps en esta TV: el botón de YouTube y la voz todavía abren todo. Pide a Beyond que termine la configuración."),
                0xFFE8A33D, "!", "Beyond™ TV"), 3_000);
    }

    private final Handler notices = new Handler(Looper.getMainLooper());

    // MARK: - A message from Beyond Family

    private final Handler handler = new Handler(Looper.getMainLooper());

    /** A card over the home screen: the icon in the message's colour, the words, who it's from. 15 seconds, or a key. */
    @Override public boolean say(String text, int colour, String icon, String from) {
        if (home == null || isFinishing()) return false;
        hideMessage();
        float k = getResources().getDisplayMetrics().widthPixels / 1920f;
        LinearLayout card = new LinearLayout(this);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(Math.round(30 * k), Math.round(26 * k), Math.round(48 * k), Math.round(26 * k));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xF2161618);
        bg.setCornerRadius(36 * k);
        bg.setStroke(Math.round(4 * k), colour);
        card.setBackground(bg);
        card.setElevation(24 * k);
        TextView badge = FeedbackActivity.text(this, icon, Ui.regular, 52 * k, 0xFFFFFFFF);
        GradientDrawable dot = new GradientDrawable();
        dot.setShape(GradientDrawable.OVAL);
        dot.setColor(colour);
        badge.setBackground(dot);
        card.addView(badge, new LinearLayout.LayoutParams(Math.round(104 * k), Math.round(104 * k)));
        LinearLayout words = new LinearLayout(this);
        words.setOrientation(LinearLayout.VERTICAL);
        words.setPadding(Math.round(30 * k), 0, 0, 0);
        TextView t = FeedbackActivity.text(this, text, Ui.semibold, 44 * k, 0xFFFFFFFF);
        t.setGravity(Gravity.START);
        t.setMaxWidth(Math.round(1100 * k));
        words.addView(t);
        TextView f = FeedbackActivity.text(this, (from == null || from.isEmpty() ? "" : Ui.tr("De ", "From ") + from + " · ")
                + Ui.tr("agora", "just now"), Ui.regular, 26 * k, 0x99FFFFFF);
        f.setGravity(Gravity.START);
        words.addView(f);
        card.addView(words);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        lp.topMargin = Math.round(70 * k);
        addContentView(card, lp);
        card.setAlpha(0f);
        card.setTranslationY(-40 * k);
        card.animate().alpha(1f).translationY(0).setDuration(320).start();
        message = card;
        handler.postDelayed(hide, 15_000);
        return true;
    }

    private final Runnable hide = this::hideMessage;

    private void hideMessage() {
        handler.removeCallbacks(hide);   // only its own timer: the screensaver's keeps going
        final View card = message;
        message = null;
        if (card == null) return;
        card.animate().alpha(0f).setDuration(300).withEndAction(() -> {
            if (card.getParent() instanceof ViewGroup) ((ViewGroup) card.getParent()).removeView(card);
        }).start();
    }
}
