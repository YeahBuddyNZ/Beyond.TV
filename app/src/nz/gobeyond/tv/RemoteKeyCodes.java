package nz.gobeyond.tv;

import android.os.Build;
import android.view.InputDevice;
import android.view.KeyEvent;

/**
 * Which of the remote's keys are app buttons, by brand, and what each opens by default. Built into both APKs: Beyond TV
 * (the home screen's own key handling and Settings > Remote Buttons) and Beyond TV Remote Buttons (the small separate
 * app with the key filter, ADR 0084). Plain Android only: nothing here may use the rest of Beyond TV.
 */
public final class RemoteKeyCodes {
    private RemoteKeyCodes() {}

    /** Remote keys we handle, with the app each opens until the user picks another. Codes read from the TCL's log. */
    public static final int KEY_NETFLIX = 4062, KEY_YOUTUBE = 190, KEY_PRIME = 4099, KEY_TCL_CHANNEL = 4020;
    /** The Netflix button on Vestel TVs and Formovie projectors: STEM_1, which the TV hands to its Netflix key receiver (dumpsys window policy). */
    public static final int KEY_STEM_NETFLIX = KeyEvent.KEYCODE_STEM_1;
    /** KTC's (NextStar) Tabii button: BUTTON_8, which the TV hands to its hot-key receiver (its log: "keycode = 195"). */
    public static final int KEY_KTC_TABII = KeyEvent.KEYCODE_BUTTON_8;
    /** Sony's app buttons, as SONY_KEY + scan code (read from a BRAVIA's log; the key codes are shared). */
    public static final int SONY_KEY = 100_000;
    public static final int KEY_SONY_CORE = SONY_KEY + 496, KEY_SONY_NETFLIX = SONY_KEY + 583, KEY_SONY_DISNEY = SONY_KEY + 491,
            KEY_SONY_PRIME = SONY_KEY + 490, KEY_SONY_YOUTUBE = SONY_KEY + 485, KEY_SONY_CRUNCHYROLL = SONY_KEY + 507;
    /** Some TCL remotes (BT_RC833) send TCL's own YouTube key instead of BUTTON_3: the same button. */
    private static final int KEY_YOUTUBE_TCL = 4065;

    /**
     * The key codes are the brand's own: on other brands they can be other buttons, so nothing here runs there.
     * Vestel builds TVs sold under other brands (F&U...), so BRAND varies: check the maker too.
     */
    public static final boolean TCL = is("TCL"), VESTEL = is("Vestel"), KTC = is("KTC"), SONY = is("Sony"), FORMOVIE = is("Formovie");
    /** Brands whose Netflix button is STEM_1, a global key (MediaTek): only that button is ours. */
    public static final boolean STEM_NETFLIX = VESTEL || FORMOVIE;

    public static final int[] KEYS = SONY
            ? new int[] {KEY_SONY_CORE, KEY_SONY_NETFLIX, KEY_SONY_DISNEY, KEY_SONY_PRIME, KEY_SONY_YOUTUBE, KEY_SONY_CRUNCHYROLL}
            : STEM_NETFLIX ? new int[] {KEY_STEM_NETFLIX}
            : KTC ? new int[] {KEY_KTC_TABII}
            : new int[] {KEY_NETFLIX, KEY_YOUTUBE, KEY_PRIME, KEY_TCL_CHANNEL};

    public static boolean supported() {
        return TCL || STEM_NETFLIX || KTC || SONY;
    }

    private static boolean is(String maker) {
        return maker.equalsIgnoreCase(Build.MANUFACTURER) || maker.equalsIgnoreCase(Build.BRAND);
    }

    /** The key as one of KEYS, or 0 when it isn't one of this TV's app buttons. Does no work beyond a few compares. */
    public static int of(KeyEvent e) {
        if (!supported()) return 0;
        // BUTTON_3 is also a game controller's button: keys from a gamepad or a joystick are left alone.
        int source = e.getSource();
        if ((source & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (source & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK) return 0;
        int keyCode = e.getKeyCode() == KEY_YOUTUBE_TCL ? KEY_YOUTUBE : e.getKeyCode();
        // Sony sends BUTTON_9 for five app buttons (BUTTON_4 for Netflix): only the scan code tells them apart.
        // BUTTON_4 is only ever Netflix, so older remotes with another scan code for it still count (ADR 0081).
        if (SONY && keyCode == KeyEvent.KEYCODE_BUTTON_4) {
            keyCode = KEY_SONY_NETFLIX;
        } else if (SONY && keyCode == KeyEvent.KEYCODE_BUTTON_9) {
            keyCode = SONY_KEY + e.getScanCode();
        }
        for (int key : KEYS) if (key == keyCode) return keyCode;
        return 0;
    }

    /** What the key opens until somebody picks another ("" = nothing, the key goes on to the TV). */
    public static String defaultApp(int keyCode) {
        switch (keyCode) {
            case KEY_NETFLIX: case KEY_STEM_NETFLIX: return "com.netflix.ninja";
            case KEY_YOUTUBE: return "com.google.android.youtube.tv";
            case KEY_PRIME: return "com.amazon.amazonvideo.livingroom";
            case KEY_TCL_CHANNEL: return "";
            // Sony (ADR 0081): with the TV's own home screen off, some BRAVIAs (2015, Android 8) leave these buttons
            // with nobody to answer them, so we open the app ourselves. "Sony default" still hands a key back.
            case KEY_SONY_NETFLIX: return "com.netflix.ninja";
            case KEY_SONY_DISNEY: return "com.disney.disneyplus";
            case KEY_SONY_PRIME: return "com.amazon.amazonvideo.livingroom";
            case KEY_SONY_YOUTUBE: return "com.google.android.youtube.tv";
            default: return "";
        }
    }
}
