package nz.gobeyond.tv;

import java.util.ArrayList;
import java.util.List;

/**
 * Keeping a Live TV channel's picture going (ADR 0084). The player says how it's doing ("playing", "buffering",
 * "error", "ended", and "tick" once a second); step says what to do: "" nothing, "calm" hide the note, "wait" show
 * "just a moment", "nudge" load the same stream again (a fresh start often clears a stall), "next" try the channel's
 * next stream, "lost" none of them would play. A stall of 3 seconds shows the note; 10 seconds nudges once, and if it
 * still won't go it moves on; a stream that hasn't started yet gets 20 seconds; four stalls in two minutes is too
 * choppy to watch, so it moves on. Same rules as steadyStep in web/livetv.js; change one, change both.
 */
final class Steady {
    static final long WAIT = 3000, NUDGE = 10000, FIRST = 20000, WINDOW = 120000;
    static final int CHOPPY = 4;

    /** Which of the channel's streams is playing (0 is the best). */
    int src;
    private long since;
    private boolean started, nudged;
    private final List<Long> stalls = new ArrayList<>();

    String step(String ev, long at, int streams) {
        if (src >= streams) return "";
        switch (ev) {
            case "playing":
                started = true;
                since = 0;
                return "calm";
            case "error":
            case "ended":
                return move(at, streams);
            case "buffering":
                if (since != 0) return "";
                since = at;
                if (!started) return "";
                stalls.add(at);
                while (!stalls.isEmpty() && at - stalls.get(0) > WINDOW) stalls.remove(0);
                return stalls.size() >= CHOPPY ? move(at, streams) : "";
            case "tick":
                if (since == 0) return "";
                long d = at - since;
                if (d >= (started ? NUDGE : FIRST)) {
                    if (started && !nudged) {
                        // A fresh start of the same stream: still a stall of its own, but no longer counted as started.
                        nudged = true;
                        since = at;
                        started = false;
                        return "nudge";
                    }
                    return move(at, streams);
                }
                return d >= WAIT ? "wait" : "";
            default:
                return "";
        }
    }

    private String move(long at, int streams) {
        src++;
        since = at;
        started = nudged = false;
        stalls.clear();
        return src >= streams ? "lost" : "next";
    }
}
