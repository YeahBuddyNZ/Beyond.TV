package nz.gobeyond.tv;

/** Steady.java, the same cases as the steady streams part of tests/livetv.test.js (ADR 0085). */
public class SteadyTest {
    private static int failed, passed;

    private static void check(String name, boolean ok) {
        if (ok) passed++;
        else { failed++; System.out.println("FAIL " + name); }
    }

    /** Events as "name@time", in order; what Steady said to each, joined with |. */
    private static String run(int streams, String... events) {
        Steady s = new Steady();
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < events.length; i++) {
            String[] e = events[i].split("@");
            if (i > 0) out.append('|');
            out.append(s.step(e[0], Long.parseLong(e[1]), streams));
        }
        return out.toString();
    }

    public static void main(String[] args) {
        check("a short hiccup does nothing", run(3, "buffering@1000", "playing@1500", "tick@2000", "buffering@3000", "tick@4000", "playing@5000")
                .equals("|calm||||calm"));
        check("starting up quietly", run(3, "buffering@1000", "tick@2000", "playing@3500").equals("||calm"));
        check("a slow start says just a moment", run(3, "buffering@1000", "tick@5000").equals("|wait"));
        check("a stream that never starts moves on after 20 seconds", run(3, "buffering@1000", "tick@20000", "tick@21000").equals("|wait|next"));
        check("a long stall nudges, then moves on", run(3, "playing@0", "buffering@1000", "tick@4000", "tick@11000", "tick@30000", "tick@31000")
                .equals("calm||wait|nudge|wait|next"));
        check("a nudge that works is calm again", run(3, "playing@0", "buffering@1000", "tick@11000", "playing@13000", "tick@14000")
                .equals("calm||nudge|calm|"));
        check("only one nudge per stream", run(3, "playing@0", "buffering@1000", "tick@11000", "playing@13000", "buffering@20000", "tick@30000")
                .equals("calm||nudge|calm||next"));
        check("an error moves on at once", run(3, "error@0").equals("next"));
        check("four stalls in two minutes is too choppy", run(3, "playing@0", "buffering@1", "playing@2", "buffering@3", "playing@4",
                "buffering@5", "playing@6", "buffering@7").equals("calm||calm||calm||calm|next"));
        check("stalls spread out are fine", !run(3, "playing@0", "buffering@1", "playing@2", "buffering@60000", "playing@60001",
                "buffering@125000", "playing@125001", "buffering@190000").contains("next"));
        check("out of streams is lost, then quiet", run(2, "error@0", "error@1", "error@2", "tick@3", "buffering@4").equals("next|lost|||"));
        check("the clock is 3, 10 and 20 seconds", Steady.WAIT == 3000 && Steady.NUDGE == 10000 && Steady.FIRST == 20000);
        System.out.println(passed + " passed, " + failed + " failed");
        if (failed > 0) System.exit(1);
    }
}
