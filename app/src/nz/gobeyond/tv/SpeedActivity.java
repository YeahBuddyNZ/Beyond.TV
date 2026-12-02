package nz.gobeyond.tv;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.StatFs;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * "Why is it slow?" (ADR 0091), from Live TV's guide: Wi-Fi or cable and how strong, the internet's speed, how long
 * YouTube takes to answer, free memory and storage, then in plain words what would help (SpeedCheck). Free up
 * memory closes apps in the background and empties apps' caches through the TV's own ADB, never asking for it from
 * here; Restart the TV restarts it. The numbers go in the TV's log, never a network's name or what anybody watches.
 */
public class SpeedActivity extends Activity {
    /** A big file from a nearby server, read for at most READ_MS, to see how fast the internet reaches the TV. */
    private static final String DOWNLOAD = "https://speed.cloudflare.com/__down?bytes=40000000";
    private static final String YOUTUBE = "https://www.youtube.com/generate_204";
    private static final long READ_MS = 8000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private float k;
    private LinearLayout rows, help, buttons;
    private Button again, free, restart;
    private boolean busy, restartAsked;
    private volatile boolean gone;

    static void open(Context c) {
        c.startActivity(new Intent(c, SpeedActivity.class));
    }

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Watchdog.install(this);
        Ui.init(this);
        k = getResources().getDisplayMetrics().widthPixels / 1920f;
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(0xFF0D0C18);
        scroll.setVerticalScrollBarEnabled(false);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Math.round(160 * k), Math.round(80 * k), Math.round(160 * k), Math.round(80 * k));
        scroll.addView(box, new ScrollView.LayoutParams(-1, -2));
        box.addView(left(FeedbackActivity.text(this, Ui.tr("Por que está lento?", "Why is it slow?", "¿Por qué va lento?"),
                Ui.displaySemibold, 56 * k, 0xFFFFFFFF)));
        box.addView(left(FeedbackActivity.text(this, Ui.tr("Verificando a conexão e a memória da TV. Leva uns 15 segundos.",
                "Checking the TV's connection and memory. It takes about 15 seconds.",
                "Revisando la conexión y la memoria de la TV. Tarda unos 15 segundos."), Ui.regular, 30 * k, 0xA6FFFFFF)));
        rows = column(box, 34);
        help = column(box, 34);
        buttons = new LinearLayout(this);
        buttons.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(-2, -2);
        bp.topMargin = Math.round(40 * k);
        box.addView(buttons, bp);
        again = button(Ui.tr("Verificar de novo", "Check again", "Revisar otra vez"), true, v -> run());
        free = button(Ui.tr("Liberar memória", "Free up memory", "Liberar memoria"), false, v -> freeUp());
        restart = button(Ui.tr("Reiniciar a TV", "Restart the TV", "Reiniciar la TV"), false, v -> restart());
        setContentView(scroll);
        again.requestFocus();
        run();
    }

    @Override protected void onDestroy() {
        gone = true;
        io.shutdownNow();
        super.onDestroy();
    }

    // MARK: - Checking

    private void run() {
        if (busy) return;
        busy = true;
        restartAsked = false;
        restart.setText(Ui.tr("Reiniciar a TV", "Restart the TV", "Reiniciar la TV"));
        rows.removeAllViews();
        help.removeAllViews();
        row(Ui.tr("Verificando…", "Checking…", "Revisando…"), "");
        io.execute(() -> {
            SpeedCheck s = measure();
            AppLog.w(s.logLine());
            handler.post(() -> {
                busy = false;
                if (!gone) show(s);
            });
        });
    }

    private SpeedCheck measure() {
        SpeedCheck s = new SpeedCheck();
        connection(s);
        memory(s);
        s.ms = reach();
        s.mbps = download();
        return s;
    }

    /** Cable or Wi-Fi, and for Wi-Fi its signal and band. No network names: we don't need them. */
    private void connection(SpeedCheck s) {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            Network n = cm == null ? null : cm.getActiveNetwork();
            NetworkCapabilities caps = n == null ? null : cm.getNetworkCapabilities(n);
            if (caps != null) {
                s.cable = caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET);
                s.wifi = caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
            }
            if (s.wifi) {
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
                WifiInfo info = wm == null ? null : wm.getConnectionInfo();
                if (info != null) {
                    int rssi = info.getRssi();
                    if (rssi < 0 && rssi > -127) s.rssi = rssi;
                    s.mhz = Math.max(0, info.getFrequency());
                }
            }
        } catch (RuntimeException e) {
            AppLog.w("speed check connection: " + e.getMessage());
        }
    }

    private void memory(SpeedCheck s) {
        try {
            ActivityManager am = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            s.freeMb = (int) (mi.availMem >> 20);
            s.totalMb = (int) (mi.totalMem >> 20);
            s.lowMemory = mi.lowMemory;
            StatFs fs = new StatFs(getFilesDir().getAbsolutePath());
            s.storageMb = (int) (fs.getAvailableBytes() >> 20);
        } catch (RuntimeException e) {
            AppLog.w("speed check memory: " + e.getMessage());
        }
    }

    /** How long YouTube takes to answer once connected: the quickest of three, after a first that sets it up. */
    private static int reach() {
        int best = -1;
        for (int i = 0; i < 4; i++) {
            try {
                long t = System.nanoTime();
                HttpURLConnection c = (HttpURLConnection) new URL(YOUTUBE).openConnection();
                c.setConnectTimeout(6000);
                c.setReadTimeout(6000);
                c.getResponseCode();
                try (InputStream in = c.getInputStream()) { while (in.read() >= 0) { } } catch (java.io.IOException ignored) { }
                int ms = (int) ((System.nanoTime() - t) / 1_000_000);
                if (i > 0 && (best < 0 || ms < best)) best = ms;
            } catch (java.io.IOException e) {
                if (i == 0) {
                    AppLog.w("speed check youtube: " + e.getMessage());
                    return -1;
                }
            }
        }
        return best;
    }

    /** Megabits a second, counted from the first byte, so a slow start doesn't hide a fast line (that's reach's job). */
    private static double download() {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(DOWNLOAD).openConnection();
            c.setConnectTimeout(6000);
            c.setReadTimeout(6000);
            try (InputStream in = c.getInputStream()) {
                byte[] buf = new byte[64 * 1024];
                int n = in.read(buf);
                if (n < 0) return -1;
                long start = System.nanoTime(), bytes = 0;
                while ((n = in.read(buf)) >= 0) {
                    bytes += n;
                    if (System.nanoTime() - start > READ_MS * 1_000_000) break;
                }
                double seconds = (System.nanoTime() - start) / 1e9;
                return seconds <= 0 ? -1 : bytes * 8 / seconds / 1e6;
            }
        } catch (java.io.IOException e) {
            AppLog.w("speed check download: " + e.getMessage());
            return -1;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    // MARK: - Showing

    private void show(SpeedCheck s) {
        rows.removeAllViews();
        String how = s.cable ? Ui.tr("Cabo", "Cable", "Cable") : s.wifi ? "Wi-Fi" : Ui.tr("Outra", "Other", "Otra");
        if (s.wifi && s.mhz > 0) how += s.mhz < 3000 ? ", 2.4 GHz" : ", 5 GHz";
        String signal = s.signal();
        if (!signal.isEmpty()) how += ", " + (signal.equals("strong") ? Ui.tr("sinal forte", "strong signal", "señal fuerte")
                : signal.equals("ok") ? Ui.tr("sinal razoável", "OK signal", "señal regular") : Ui.tr("sinal fraco", "weak signal", "señal débil"));
        row(Ui.tr("Conexão", "Connection", "Conexión"), how);
        row(Ui.tr("Velocidade da internet", "Internet speed", "Velocidad de internet"),
                s.mbps < 0 ? "–" : Math.round(s.mbps) + " Mbit/s");
        row(Ui.tr("Tempo até o YouTube", "Reaching YouTube", "Tiempo hasta YouTube"), s.ms < 0 ? "–" : s.ms + " ms");
        if (s.freeMb >= 0) row(Ui.tr("Memória livre", "Free memory", "Memoria libre"), s.freeMb + " MB / " + s.totalMb + " MB");
        if (s.storageMb >= 0) row(Ui.tr("Espaço livre", "Free storage", "Espacio libre"), gb(s.storageMb));
        help.removeAllViews();
        help.addView(left(FeedbackActivity.text(this, Ui.tr("O que ajudaria", "What would help", "Qué ayudaría"),
                Ui.displaySemibold, 38 * k, 0xFFFFFFFF)));
        for (String a : s.advice()) line(words(a));
        again.requestFocus();
    }

    private static String gb(int mb) {
        return mb >= 1024 ? String.format(Ui.locale(), "%.1f GB", mb / 1024f) : mb + " MB";
    }

    private static String words(String advice) {
        switch (advice) {
            case "offline":
                return Ui.tr("A TV não está alcançando a internet. Verifique o Wi-Fi ou o cabo e o roteador.",
                        "The TV isn't reaching the internet. Check the Wi-Fi or cable, and the router.",
                        "La TV no llega a internet. Revisa el Wi-Fi o el cable, y el router.");
            case "weak_wifi":
                return Ui.tr("O Wi-Fi está fraco onde a TV fica. Um cabo de rede até o roteador é o que mais ajuda.",
                        "The Wi-Fi is weak where the TV is. A network cable to the router helps most, or move the router closer.",
                        "El Wi-Fi está débil donde está la TV. Un cable de red al router es lo que más ayuda.");
            case "band":
                return Ui.tr("A TV está no Wi-Fi de 2.4 GHz, que é mais lento. Conecte no de 5 GHz se o roteador tiver.",
                        "The TV is on the slower 2.4 GHz Wi-Fi. Join the 5 GHz one if your router has it.",
                        "La TV está en el Wi-Fi de 2.4 GHz, más lento. Conéctala al de 5 GHz si el router lo tiene.");
            case "slow":
                return Ui.tr("A internet chega devagar na TV. Teste com menos aparelhos usando a internet, ou fale com o provedor.",
                        "The internet is reaching the TV slowly. Try with fewer devices online, or ask your internet provider.",
                        "Internet llega lento a la TV. Prueba con menos aparatos conectados, o habla con tu proveedor.");
            case "far":
                return Ui.tr("O YouTube demora para responder. Reinicie o roteador, e depois a TV.",
                        "YouTube is slow to answer. Restart the router, then the TV.",
                        "YouTube tarda en responder. Reinicia el router y después la TV.");
            case "memory":
                return Ui.tr("A TV está com pouca memória. Aperte Liberar memória, ou Reiniciar a TV.",
                        "The TV is short on memory. Press Free up memory, or Restart the TV.",
                        "La TV tiene poca memoria. Pulsa Liberar memoria, o Reiniciar la TV.");
            case "storage":
                return Ui.tr("A TV está quase sem espaço. Apague apps que vocês não usam nas Configurações da TV.",
                        "The TV is nearly out of storage. Remove apps you don't use in the TV's Settings.",
                        "La TV casi no tiene espacio. Quita apps que no uses en los Ajustes de la TV.");
            default:
                return Ui.tr("A conexão e a TV parecem bem. Se um canal ainda trava, o problema é a transmissão dele: tente outro.",
                        "The connection and the TV look fine. If one channel still stutters, it's that channel's stream: try another.",
                        "La conexión y la TV se ven bien. Si un canal sigue trabándose, es su emisión: prueba otro.");
        }
    }

    // MARK: - Free up memory, restart

    /** Background apps closed and apps' caches emptied, through the TV's own ADB if it already allows our key. */
    private void freeUp() {
        if (busy) return;
        busy = true;
        free.setText(Ui.tr("Liberando…", "Freeing up…", "Liberando…"));
        io.execute(() -> {
            int before = freeMb();
            String result;
            try (Adb adb = Adb.connect(getApplicationContext(), 0, null)) {
                adb.shell("am kill-all");
                adb.shell("pm trim-caches 4096G");
                int after = freeMb();
                AppLog.w("free memory: " + before + " -> " + after + " MB");
                result = Ui.tr("Pronto. Memória livre agora: ", "Done. Free memory now: ", "Listo. Memoria libre ahora: ") + after + " MB";
            } catch (java.io.IOException | RuntimeException e) {
                AppLog.w("free memory: " + e.getMessage());
                result = Ui.tr("Esta TV ainda não deixa o Beyond™ TV fazer isso. Desligue a TV da tomada por um minuto: limpa a memória melhor que tudo.",
                        "This TV doesn't let Beyond™ TV do that yet. Unplug the TV at the wall for a minute instead: that clears its memory best.",
                        "Esta TV aún no deja que Beyond™ TV lo haga. Desenchufa la TV un minuto: eso limpia la memoria mejor que nada.");
            }
            String said = result;
            handler.post(() -> {
                busy = false;
                if (gone) return;
                free.setText(Ui.tr("Liberar memória", "Free up memory", "Liberar memoria"));
                line(said);
            });
        });
    }

    private int freeMb() {
        ActivityManager am = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
        ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
        am.getMemoryInfo(mi);
        return (int) (mi.availMem >> 20);
    }

    /** The first press asks, the second restarts: a restart clears an old TV's memory properly, standby doesn't. */
    private void restart() {
        if (busy) return;
        if (!restartAsked) {
            restartAsked = true;
            restart.setText(Ui.tr("Aperte de novo para reiniciar", "Press again to restart", "Pulsa otra vez para reiniciar"));
            return;
        }
        busy = true;
        io.execute(() -> {
            try (Adb adb = Adb.connect(getApplicationContext(), 0, null)) {
                AppLog.w("restart: asked from Why is it slow?");
                adb.shell("svc power reboot || reboot");
            } catch (java.io.IOException | RuntimeException e) {
                AppLog.w("restart: " + e.getMessage());
                handler.post(() -> {
                    busy = false;
                    if (gone) return;
                    restartAsked = false;
                    restart.setText(Ui.tr("Reiniciar a TV", "Restart the TV", "Reiniciar la TV"));
                    line(Ui.tr("Esta TV não deixa o Beyond™ TV reiniciá-la. Desligue a TV da tomada por um minuto.",
                            "This TV doesn't let Beyond™ TV restart it. Unplug the TV at the wall for a minute.",
                            "Esta TV no deja que Beyond™ TV la reinicie. Desenchufa la TV un minuto."));
                });
            }
        });
    }

    // MARK: - Pieces

    private LinearLayout column(LinearLayout box, int top) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = Math.round(top * k);
        box.addView(c, lp);
        return c;
    }

    private TextView left(TextView t) {
        t.setGravity(Gravity.START);
        return t;
    }

    private void row(String label, String value) {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        TextView l = left(FeedbackActivity.text(this, label, Ui.regular, 32 * k, 0xA6FFFFFF));
        r.addView(l, new LinearLayout.LayoutParams(Math.round(520 * k), -2));
        r.addView(left(FeedbackActivity.text(this, value, Ui.semibold, 32 * k, 0xFFFFFFFF)), new LinearLayout.LayoutParams(-2, -2));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = Math.round(12 * k);
        rows.addView(r, lp);
    }

    private void line(String text) {
        TextView t = left(FeedbackActivity.text(this, "•  " + text, Ui.regular, 32 * k, 0xFFFFFFFF));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = Math.round(14 * k);
        help.addView(t, lp);
    }

    private Button button(String label, boolean primary, View.OnClickListener click) {
        Button b = FeedbackActivity.button(this, label, k, primary);
        b.setOnClickListener(click);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, Math.round(84 * k));
        lp.rightMargin = Math.round(24 * k);
        buttons.addView(b, lp);
        return b;
    }
}
