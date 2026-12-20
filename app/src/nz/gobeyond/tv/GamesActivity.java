package nz.gobeyond.tv;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.IOException;
import java.io.InputStream;

/**
 * Games, from the remote (ADR 0021): every game and family activity starts here on the TV, no phone needed. Karaoke,
 * board and card games against the robots, silly party games, Milo's Remote Control Land, London's Candy Land, Leo's Brick World, Talia's Music World, Milo's Dino and Spider World, Build it and the light show (all TableActivity), a party, quiz night, the dinner
 * question, the tidy-up race, Bedtime (ADR 0063) and How to play. Quiz night and the dinner question need Beyond Family, because everyone answers on their
 * phones. Same as Games.open in web/games.js: a picture for each, in groups (ADR 0047; four since Build it, ADR 0052, so they scroll). A game opens on top of
 * this screen and it stays open, so Back from a game comes back here, one step, not out to the home screen.
 * The last game played leads Keep watching on the home screen, and Continue there opens it again on top of this screen
 * (extra GAME, ADR 0058).
 */
public class GamesActivity extends Activity {
    static void open(Context c) {
        c.startActivity(new Intent(c, GamesActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** Continue on the home screen: this screen, with that game started on top of it. */
    static void play(Context c, String id) {
        c.startActivity(new Intent(c, GamesActivity.class).putExtra(GAME, id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    static final String GAME = "game";

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Watchdog.install(this);
        Ui.init(this);
        float k = getResources().getDisplayMetrics().widthPixels / 1920f;

        FrameLayout root = new FrameLayout(this);
        // The four dots beside the heading, as on LG and Samsung, so the pictures have the whole screen below.
        root.addView(new FeedbackActivity.Backdrop(this, 160, 92, 50), new FrameLayout.LayoutParams(-1, -1));
        TextView title = FeedbackActivity.text(this, Ui.tr("Jogos", "Games", "Juegos"), Ui.displaySemibold, 60 * k, 0xFFFFFFFF);
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-2, -2);
        tp.leftMargin = Math.round(206 * k);
        tp.topMargin = Math.round(52 * k);
        root.addView(title, tp);

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setClipChildren(false);
        column.setClipToPadding(false);
        column.setPadding(Math.round(126 * k), Math.round(44 * k), 0, Math.round(40 * k));
        // Four groups since Build it (ADR 0052), more than a screen: the list scrolls to the focused row by itself.
        ScrollView scroll = new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.setFillViewport(true);
        scroll.addView(column, new FrameLayout.LayoutParams(-1, -2));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -1);
        lp.topMargin = Math.round(124 * k);
        root.addView(scroll, lp);
        root.setClipChildren(false);

        boolean linked = Family.linked(this);
        Object[][][] groups = groups(this);
        View first = null;
        Runnable resume = null;
        String want = getIntent().getStringExtra(GAME);
        int tw = Math.round(316 * k), th = Math.round(178 * k);
        for (Object[][] group : groups) {
            TextView name = FeedbackActivity.text(this, (String) group[0][0], Ui.displaySemibold, 30 * k, 0xBFFFFFFF);
            name.setGravity(Gravity.START);
            name.setPadding(Math.round(6 * k), 0, 0, Math.round(14 * k));
            column.addView(name, new LinearLayout.LayoutParams(-2, -2));
            LinearLayout row = new LinearLayout(this);
            row.setClipChildren(false);
            row.setClipToPadding(false);
            LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-1, th);
            rp.bottomMargin = Math.round(40 * k);
            column.addView(row, rp);
            for (int i = 1; i < group.length; i++) {
                final String id = (String) group[i][0], label = (String) group[i][1];
                View tile = tile(id, label, k);
                final Runnable game = (Runnable) group[i][2];
                // A game played goes to the front of Keep watching (kept on the TV only). How to play and the
                // phone games aren't something to continue.
                final boolean keep = !"guides".equals(id) && !"quiz".equals(id) && !"dinner".equals(id);
                final Runnable run = () -> {
                    if (keep) Watched.add(this, "beyond:game:" + id, label, "", "", "");
                    // Kea the coach (ADR 0075): the first time, a native game's guide is offered first (the
                    // WebView ones get Kea in table-host.js).
                    if (coachFirst(this, id)) TableActivity.open(this, "coach:" + id);
                    else game.run();
                };
                tile.setOnClickListener(v -> run.run());
                if (keep && id.equals(want)) resume = run;
                LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(tw, th);
                bp.rightMargin = Math.round(22 * k);
                row.addView(tile, bp);
                if (first == null) first = tile;
            }
        }
        if (!linked) {
            // In the list after the last group, so it scrolls with them and never covers a row.
            TextView hint = FeedbackActivity.text(this, Ui.tr(
                    "Quiz da noite e a pergunta do jantar precisam do Beyond Family: todos respondem no celular. Conecte em Configurações.",
                    "Quiz night and the dinner question need Beyond Family, because everyone answers on their phone. Link it in Settings.",
                    "La noche de quiz y la pregunta de la cena necesitan Beyond Family: todos responden en el teléfono. Conéctalo en Ajustes."),
                    Ui.regular, 24 * k, 0x99FFFFFF);
            hint.setGravity(Gravity.START);
            hint.setPadding(Math.round(6 * k), 0, Math.round(132 * k), 0);
            column.addView(hint, new LinearLayout.LayoutParams(-1, -2));
        }

        setContentView(root);
        first.requestFocus();
        if (resume != null) resume.run();
    }

    /** A game's name in the TV's language, for its screen in Keep watching. Empty when there's no such game. */
    static String nameOf(String id) {
        switch (id) {
            case "rcland": return Ui.tr("Terra do Controle Remoto do Milo", "Milo's Remote Control Land", "La Tierra Teledirigida de Milo");
            case "candy": return Ui.tr("A Terra dos Doces da London", "London's Candy Land", "La Tierra de los Dulces de London");
            case "bricks": return Ui.tr("O Mundo dos Blocos do Leo", "Leo's Brick World", "El Mundo de Bloques de Leo");
            case "tunes": return Ui.tr("O Mundo da Música da Talia", "Talia's Music World", "El Mundo de la Música de Talia");
            case "dinos": return Ui.tr("O Mundo dos Dinossauros e Aranhas do Milo", "Milo's Dino and Spider World", "El Mundo de Dinos y Arañas de Milo");
            case "fourrow": return Ui.tr("Quatro em linha", "Four in a row", "Cuatro en raya");
            case "arcade": return Ui.tr("Fliperama", "Arcade", "Arcade");
            case "table": return Ui.tr("Jogos de tabuleiro e cartas", "Board and card games", "Juegos de mesa y cartas");
            case "silly": return Ui.tr("Jogos bobos", "Silly games", "Juegos locos");
            case "road": return Ui.tr("Construir uma estrada", "Build a road", "Construir una carretera");
            case "bridge": return Ui.tr("Construir uma ponte", "Build a bridge", "Construir un puente");
            case "town": return Ui.tr("Planejar uma cidade", "Plan a town", "Planear un pueblo");
            case "karaoke": return Ui.tr("Karaokê", "Karaoke", "Karaoke");
            case "party": return Ui.tr("Festa", "Party", "Fiesta");
            case "lights": return Ui.tr("Show de luzes", "Light show", "Show de luces");
            case "lunch": return Ui.tr("Lanches da escola", "School lunches", "Almuerzos del cole");
            case "tidy": return Ui.tr("Corrida da arrumação", "Tidy-up race", "Carrera de ordenar");
            case "bedtime": return Ui.tr("Respirar para dormir", "Bedtime breathing", "Respirar para dormir");
            default: return "";
        }
    }

    /**
     * The groups, in the same order as Games.open in web/games.js (ADR 0047). Each: picture (web/games/<id>.jpg), name,
     * what it opens from `a`. Find (AskActivity, ADR 0062) opens a game from the same list.
     */
    static Object[][][] groups(Activity a) {
        return new Object[][][] {
                {{Ui.tr("Vamos jogar", "Let's play", "¡A jugar!")},
                        // Milo's Remote Control Land (web/rcland.js, ADR 0046), in TableActivity's WebView like the arcade.
                        {"rcland", Ui.tr("Terra do Controle Remoto do Milo", "Milo's Remote Control Land", "La Tierra Teledirigida de Milo"), (Runnable) () -> TableActivity.open(a, "rcland")},
                        // London's Candy Land (web/candy.js, ADR 0053), in the same WebView.
                        {"candy", Ui.tr("A Terra dos Doces da London", "London's Candy Land", "La Tierra de los Dulces de London"), (Runnable) () -> TableActivity.open(a, "candy")},
                        // Leo's Brick World (web/bricks.js on web/worldkit.js, ADRs 0111 and 0112), in the same WebView.
                        {"bricks", Ui.tr("O Mundo dos Blocos do Leo", "Leo's Brick World", "El Mundo de Bloques de Leo"), (Runnable) () -> TableActivity.open(a, "bricks")},
                        // Talia's Music World (web/tunes.js, ADR 0113), in the same WebView.
                        {"tunes", Ui.tr("O Mundo da Música da Talia", "Talia's Music World", "El Mundo de la Música de Talia"), (Runnable) () -> TableActivity.open(a, "tunes")},
                        // Milo's Dino and Spider World (web/dinos.js, ADR 0114), in the same WebView.
                        {"dinos", Ui.tr("O Mundo dos Dinossauros e Aranhas do Milo", "Milo's Dino and Spider World", "El Mundo de Dinos y Arañas de Milo"), (Runnable) () -> TableActivity.open(a, "dinos")},
                        // Four in a row (web/fourrow.js, ADR 0118), also against another TV in the house, in the same WebView.
                        {"fourrow", Ui.tr("Quatro em linha", "Four in a row", "Cuatro en raya"), (Runnable) () -> TableActivity.open(a, "fourrow")},
                        {"arcade", Ui.tr("Fliperama", "Arcade", "Arcade"), (Runnable) () -> TableActivity.open(a, "arcade")},
                        {"table", Ui.tr("Jogos de tabuleiro e cartas", "Board and card games", "Juegos de mesa y cartas"), (Runnable) () -> TableActivity.open(a)},
                        {"silly", Ui.tr("Jogos bobos", "Silly games", "Juegos locos"), (Runnable) () -> TableActivity.open(a, "silly")},
                        // A guide to every game (web/guides.js, ADR 0043), read in TableActivity's WebView like the board games.
                        {"guides", Ui.tr("Como jogar", "How to play", "Cómo jugar"), (Runnable) () -> TableActivity.open(a, "guides")}},
                // Build it (web/builder.js, ADR 0052): real building jobs with the machines, in TableActivity's WebView.
                {{Ui.tr("Construir", "Build it", "A construir")},
                        {"road", Ui.tr("Construir uma estrada", "Build a road", "Construir una carretera"), (Runnable) () -> TableActivity.open(a, "road")},
                        {"bridge", Ui.tr("Construir uma ponte", "Build a bridge", "Construir un puente"), (Runnable) () -> TableActivity.open(a, "bridge")},
                        {"town", Ui.tr("Planejar uma cidade", "Plan a town", "Planear un pueblo"), (Runnable) () -> TableActivity.open(a, "town")}},
                {{Ui.tr("Hora da festa", "Party time", "Hora de fiesta")},
                        {"karaoke", Ui.tr("Karaokê", "Karaoke", "Karaoke"), (Runnable) () -> KaraokePickActivity.open(a)},
                        {"party", Ui.tr("Festa", "Party", "Fiesta"), (Runnable) () -> PartyPickActivity.open(a)},
                        {"lights", Ui.tr("Show de luzes", "Light show", "Show de luces"), (Runnable) () -> TableActivity.open(a, "lights")},
                        {"quiz", Ui.tr("Quiz da noite", "Quiz night", "Noche de quiz"), (Runnable) () -> family(a, "quiz")},
                        {"dinner", Ui.tr("Pergunta do jantar", "Dinner question", "Pregunta de la cena"), (Runnable) () -> family(a, "question")}},
                {{Ui.tr("Em casa", "Round the house", "En casa")},
                        {"lunch", Ui.tr("Lanches da escola", "School lunches", "Almuerzos del cole"), (Runnable) () -> TableActivity.open(a, "lunch")},
                        {"tidy", Ui.tr("Corrida da arrumação", "Tidy-up race", "Carrera de ordenar"), (Runnable) () -> TidyActivity.open(a, 10)},
                        // Daily chores and the family scoreboard (web/chores.js, web/scores.js, ADR 0057), in TableActivity's WebView.
                        {"chores", Ui.tr("Tarefas do dia", "Daily chores", "Tareas del día"), (Runnable) () -> TableActivity.open(a, "chores")},
                        {"scores", Ui.tr("Placar da família", "Family scoreboard", "Marcador familiar"), (Runnable) () -> TableActivity.open(a, "scores")},
                        {"bedtime", Ui.tr("Hora de dormir", "Bedtime", "Hora de dormir"), (Runnable) () -> BedtimeActivity.open(a, 0)}},
        };
    }

    /** The games drawn natively rather than in TableActivity's WebView: Kea the coach's offer goes in front of these here. */
    static final java.util.Set<String> NATIVE = new java.util.HashSet<>(java.util.Arrays.asList("karaoke", "party", "quiz", "dinner", "tidy", "bedtime"));

    /** The guide for a game in web/guides.js: the dinner question's is "question", the rest share the id. */
    static String guideOf(String id) { return "dinner".equals(id) ? "question" : id; }

    /** True the first time a native game starts on this TV (quiz night and the dinner question only once linked). */
    static boolean coachFirst(Context c, String id) {
        if (!NATIVE.contains(id) || Prefs.coached(guideOf(id))) return false;
        return !("quiz".equals(id) || "dinner".equals(id)) || Family.linked(c);
    }

    /** Opens a native game's How to play (web/guides.js) from its own screen. */
    static void howToPlay(Context c, String id) { TableActivity.open(c, "guide:" + guideOf(id)); }

    /** Opens one game by its id from `a`; false when there's no such game. */
    static boolean start(Activity a, String id) {
        for (Object[][] group : groups(a)) {
            for (int i = 1; i < group.length; i++) {
                if (group[i][0].equals(id)) {
                    ((Runnable) group[i][2]).run();
                    return true;
                }
            }
        }
        return false;
    }

    /** One game: its picture, its name over the bottom, a little bigger with a lilac ring when it has the focus. */
    private View tile(String id, String label, float k) {
        FrameLayout tile = new FrameLayout(this);
        float radius = 22 * k;
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(0xFF2C2458);
        shape.setCornerRadius(radius);
        tile.setBackground(shape);
        tile.setClipToOutline(true);
        tile.setFocusable(true);
        tile.setClickable(true);
        ImageView pic = new ImageView(this);
        pic.setScaleType(ImageView.ScaleType.CENTER_CROP);
        try (InputStream in = getAssets().open("games/" + id + ".jpg")) {
            pic.setImageBitmap(BitmapFactory.decodeStream(in));
        } catch (IOException ignored) { /* the name still shows */ }
        tile.addView(pic, new FrameLayout.LayoutParams(-1, -1));
        TextView name = FeedbackActivity.text(this, label, Ui.semibold, 24 * k, 0xFFFFFFFF);
        name.setGravity(Gravity.START | Gravity.BOTTOM);
        name.setMaxLines(2);
        name.setLineSpacing(0, 0.95f);
        name.setPadding(Math.round(16 * k), Math.round(34 * k), Math.round(16 * k), Math.round(12 * k));
        name.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] {0x000D0C18, 0xD90D0C18}));
        tile.addView(name, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        // The ring sits on top of the picture, inside the rounded corners.
        GradientDrawable ring = new GradientDrawable();
        ring.setColor(0);
        ring.setCornerRadius(radius);
        ring.setStroke(Math.round(5 * k), Glow.LILAC);
        View over = new View(this);
        over.setBackground(ring);
        over.setVisibility(View.INVISIBLE);
        tile.addView(over, new FrameLayout.LayoutParams(-1, -1));
        tile.setOnFocusChangeListener((v, focused) -> {
            over.setVisibility(focused ? View.VISIBLE : View.INVISIBLE);
            v.animate().scaleX(focused ? 1.1f : 1).scaleY(focused ? 1.1f : 1).setDuration(160).start();
            v.setElevation(focused ? 12 * k : 0);
        });
        return tile;
    }

    /** Quiz night or the dinner question: Beyond Family starts it, and its command opens the game on every TV. */
    private static boolean busy;

    /** Quiz night or the dinner question: Beyond Family starts it, and its command opens the game on every TV. */
    static void family(Activity a, String kind) {
        if (!Family.linked(a)) {
            Toast.makeText(a, Ui.tr("Conecte o Beyond Family primeiro, em Configurações.",
                    "Link Beyond Family first, in Settings.", "Conecta Beyond Family primero, en Ajustes."), Toast.LENGTH_LONG).show();
            return;
        }
        if (busy) return;
        busy = true;
        Family.game(a, kind, "start", err -> {
            busy = false;
            if (err != null) Toast.makeText(a, err, Toast.LENGTH_SHORT).show();
            else a.finish();
        });
    }
}
