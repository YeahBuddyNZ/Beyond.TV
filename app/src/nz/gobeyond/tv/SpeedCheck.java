package nz.gobeyond.tv;

import java.util.ArrayList;
import java.util.List;

/**
 * "Why is it slow?" (ADR 0090): what the TV measured, and what would help, worst first. Plain Java, so
 * tests/SpeedCheckTest.java runs it without a TV. SpeedActivity does the measuring and the words.
 */
final class SpeedCheck {
    /** A live HD channel wants about 5 Mbit/s all the time; below this it stutters at busy times. */
    static final double SLOW_MBPS = 8;
    /** Wi-Fi weaker than this (dBm) drops packets, and live video stalls when it does. */
    static final int WEAK_DBM = -70;
    /** Reaching YouTube slower than this (ms) makes channels slow to start. */
    static final int FAR_MS = 150;
    /** Less free memory than this (MB) and the TV starts closing apps, YouTube's player included. */
    static final int LOW_MEMORY_MB = 250;
    /** Less free storage than this (MB) and YouTube has no room for its buffer. */
    static final int LOW_STORAGE_MB = 500;

    boolean cable, wifi;
    /** Wi-Fi signal in dBm (0: unknown), its band in MHz (0: unknown). */
    int rssi, mhz;
    /** Download speed in Mbit/s, time to reach YouTube in ms; below 0 when that check failed. */
    double mbps = -1;
    int ms = -1;
    /** Free and total memory, free storage, in MB; below 0 when unknown. */
    int freeMb = -1, totalMb = -1, storageMb = -1;
    boolean lowMemory;

    /** Strong, OK or weak, from the signal; "" when it isn't Wi-Fi or the TV didn't say. */
    String signal() {
        if (!wifi || rssi == 0) return "";
        return rssi >= -60 ? "strong" : rssi > WEAK_DBM ? "ok" : "weak";
    }

    /** What would help, worst first: offline, weak_wifi, band, slow, far, memory, storage, or fine on its own. */
    List<String> advice() {
        List<String> out = new ArrayList<>();
        if (mbps < 0 && ms < 0) {
            out.add("offline");
            return out;
        }
        if ("weak".equals(signal())) out.add("weak_wifi");
        if (wifi && mhz > 0 && mhz < 3000) out.add("band");
        if (mbps >= 0 && mbps < SLOW_MBPS) out.add("slow");
        if (ms > FAR_MS) out.add("far");
        if (lowMemory || freeMb >= 0 && freeMb < LOW_MEMORY_MB) out.add("memory");
        if (storageMb >= 0 && storageMb < LOW_STORAGE_MB) out.add("storage");
        if (out.isEmpty()) out.add("fine");
        return out;
    }

    /** One line for the TV's log: numbers only, never a network's name or what anybody watches. */
    String logLine() {
        StringBuilder b = new StringBuilder("speed check: ");
        b.append(cable ? "cable" : wifi ? "wifi" : "other");
        if (wifi && mhz > 0) b.append(mhz < 3000 ? " 2.4GHz" : " 5GHz");
        if (wifi && rssi != 0) b.append(' ').append(rssi).append("dBm");
        b.append(", ").append(mbps < 0 ? "no download" : String.format(java.util.Locale.ROOT, "%.1f Mbit/s", mbps));
        b.append(", ").append(ms < 0 ? "no youtube" : ms + " ms");
        if (freeMb >= 0) b.append(", memory ").append(freeMb).append('/').append(totalMb).append(" MB");
        if (storageMb >= 0) b.append(", storage ").append(storageMb).append(" MB");
        b.append(", ").append(String.join(",", advice()));
        return b.toString();
    }
}
