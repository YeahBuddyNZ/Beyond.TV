package nz.gobeyond.tv;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

/**
 * Settings › Beyond website (ADR 0101). Not linked: a six-letter code, big, for a grown-up to type at
 * gobeyond.nz/account/network; it checks every few seconds and closes itself once the website says yes. Linked: a way
 * to unlink. Behind the grown-up PIN for a kid, because Settings is. Same as SiteLink.link in web/sitelink.js.
 */
public class SiteLinkActivity extends Activity {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private LinearLayout column;
    private TextView code, note;
    private float k;
    private volatile boolean open;

    static void open(Context c) {
        c.startActivity(new Intent(c, SiteLinkActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Watchdog.install(this);
        Ui.init(this);
        k = getResources().getDisplayMetrics().widthPixels / 1920f;
        root = new FrameLayout(this);
        root.addView(new FeedbackActivity.Backdrop(this), new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
    }

    @Override protected void onResume() {
        super.onResume();
        open = true;
        if (SiteLink.paired(this)) manage();
        else link();
    }

    @Override protected void onPause() {
        open = false;
        handler.removeCallbacksAndMessages(null);
        super.onPause();
    }

    private LinearLayout page(String heading, String sub) {
        if (column != null) root.removeView(column);
        column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER_HORIZONTAL);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER);
        lp.topMargin = Math.round(80 * k);
        root.addView(column, lp);
        column.addView(FeedbackActivity.text(this, heading, Ui.displaySemibold, 60 * k, 0xFFFFFFFF));
        if (sub != null) {
            TextView t = FeedbackActivity.text(this, sub, Ui.regular, 28 * k, 0xCCFFFFFF);
            t.setPadding(Math.round(260 * k), Math.round(14 * k), Math.round(260 * k), 0);
            column.addView(t);
        }
        return column;
    }

    private Button button(LinearLayout row, String label, boolean primary, View.OnClickListener run) {
        Button b = FeedbackActivity.button(this, label, k, primary);
        b.setOnClickListener(run);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(-2, Math.round(84 * k));
        bp.leftMargin = bp.rightMargin = Math.round(12 * k);
        row.addView(b, bp);
        return b;
    }

    private LinearLayout buttons(LinearLayout parent) {
        LinearLayout r = new LinearLayout(this);
        r.setGravity(Gravity.CENTER);
        r.setPadding(0, Math.round(50 * k), 0, 0);
        parent.addView(r, new LinearLayout.LayoutParams(-1, -2));
        return r;
    }

    private void link() {
        LinearLayout c = page(Ui.tr("Ligue esta TV ao site", "Link this TV to the website"),
                Ui.tr("No celular ou computador, abra gobeyond.nz/account/network, e digite",
                        "On your phone or computer, open gobeyond.nz/account/network, and type"));
        code = FeedbackActivity.text(this, "", Ui.displaySemibold, 150 * k, 0xFFFFFFFF);
        code.setLetterSpacing(0.12f);
        code.setPadding(0, Math.round(40 * k), 0, Math.round(10 * k));
        c.addView(code);
        note = FeedbackActivity.text(this, "", Ui.regular, 26 * k, 0x99FFFFFF);
        c.addView(note);
        button(buttons(c), Ui.tr("Cancelar", "Cancel"), false, v -> finish()).requestFocus();
        hello();
    }

    private void hello() {
        code.setText("");
        note.setText(Ui.tr("Falando com o site da Beyond…", "Talking to the Beyond website…"));
        final Context app = getApplicationContext();
        new Thread(() -> {
            try {
                JSONObject res = SiteLink.code(app);
                handler.post(() -> {
                    if (!open) return;
                    if (res.optBoolean("paired")) { done(app); return; }
                    String c = res.optString("code");
                    code.setText(c.length() == 6 ? c.substring(0, 3) + " " + c.substring(3) : c);
                    note.setText(Ui.tr("Digite o código em gobeyond.nz/account/network. Ele vale por 15 min.",
                            "Type the code at gobeyond.nz/account/network. It lasts 15 minutes."));
                    check(3000);
                });
            } catch (Exception e) {
                handler.post(() -> {
                    if (!open) return;
                    note.setText(Ui.tr("Não deu para falar com o site da Beyond. Veja a internet da TV e tente de novo.",
                            "Couldn't reach the Beyond website. Check the TV's internet and try again."));
                    handler.postDelayed(this::hello, 10_000);
                });
            }
        }, "beyond-site-link").start();
    }

    private void check(long delay) {
        handler.postDelayed(() -> {
            if (!open) return;
            final Context app = getApplicationContext();
            new Thread(() -> {
                JSONObject res;
                try {
                    res = SiteLink.sync(app);
                } catch (SiteLink.Fail f) {
                    handler.post(() -> { if (!open) return; if (f.status == 404) hello(); else check(5000); });
                    return;
                } catch (Exception e) {
                    handler.post(() -> check(5000));
                    return;
                }
                handler.post(() -> {
                    if (!open) return;
                    if (!res.optBoolean("paired")) {
                        String c = res.optString("code");
                        if (c.length() == 6) code.setText(c.substring(0, 3) + " " + c.substring(3));
                        check(3000);
                        return;
                    }
                    done(app);
                });
            }, "beyond-site-check").start();
        }, delay);
    }

    private void done(Context app) {
        SiteLink.start(app);
        Toast.makeText(app, Ui.tr("Ligada ao site da Beyond", "Linked to the Beyond website"), Toast.LENGTH_LONG).show();
        finish();
    }

    private void manage() {
        LinearLayout c = page(Ui.tr("Ligada ao site da Beyond", "Linked to the Beyond website"),
                Ui.tr("Os adultos escolhem em gobeyond.nz/account/network quais canais as crianças podem ver.",
                        "Grown-ups choose at gobeyond.nz/account/network which channels kids can watch."));
        LinearLayout row = buttons(c);
        button(row, Ui.tr("Pronto", "Done"), true, v -> finish()).requestFocus();
        button(row, Ui.tr("Desligar esta TV", "Unlink this TV"), false, v -> {
            SiteLink.forget(this);
            Prefs.version++;
            Toast.makeText(this, Ui.tr("Desligada do site da Beyond", "Unlinked from the Beyond website"), Toast.LENGTH_LONG).show();
            finish();
        });
    }
}
