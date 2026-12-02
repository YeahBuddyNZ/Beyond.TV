package nz.gobeyond.tv;

import java.util.Arrays;

/** SpeedCheck.java: what "Why is it slow?" tells people from what the TV measured (ADR 0091). */
public class SpeedCheckTest {
    private static int failed, passed;

    private static void check(String name, boolean ok) {
        if (ok) passed++;
        else { failed++; System.out.println("FAIL " + name); }
    }

    private static SpeedCheck good() {
        SpeedCheck s = new SpeedCheck();
        s.wifi = true;
        s.rssi = -55;
        s.mhz = 5180;
        s.mbps = 42;
        s.ms = 30;
        s.freeMb = 600;
        s.totalMb = 1500;
        s.storageMb = 3000;
        return s;
    }

    public static void main(String[] args) {
        check("a good TV is fine", good().advice().equals(Arrays.asList("fine")));

        SpeedCheck off = new SpeedCheck();
        check("nothing answered is offline, and only that", off.advice().equals(Arrays.asList("offline")));

        SpeedCheck weak = good();
        weak.rssi = -74;
        check("weak Wi-Fi", weak.advice().equals(Arrays.asList("weak_wifi")) && weak.signal().equals("weak"));
        weak.rssi = -70;
        check("-70 is already weak", weak.signal().equals("weak"));
        weak.rssi = -65;
        check("-65 is OK", weak.signal().equals("ok") && weak.advice().equals(Arrays.asList("fine")));

        SpeedCheck band = good();
        band.mhz = 2437;
        check("2.4 GHz suggests 5 GHz", band.advice().equals(Arrays.asList("band")));

        SpeedCheck cable = good();
        cable.wifi = false;
        cable.cable = true;
        cable.rssi = -90;
        cable.mhz = 2437;
        check("a cable never gets Wi-Fi advice", cable.advice().equals(Arrays.asList("fine")) && cable.signal().isEmpty());

        SpeedCheck slow = good();
        slow.mbps = 4.2;
        check("slow internet", slow.advice().equals(Arrays.asList("slow")));
        slow.mbps = 8;
        check("8 Mbit/s is enough", slow.advice().equals(Arrays.asList("fine")));

        SpeedCheck far = good();
        far.ms = 400;
        check("slow to reach YouTube", far.advice().equals(Arrays.asList("far")));

        SpeedCheck mem = good();
        mem.freeMb = 180;
        check("short on memory", mem.advice().equals(Arrays.asList("memory")));
        mem.freeMb = 600;
        mem.lowMemory = true;
        check("Android saying low memory counts too", mem.advice().equals(Arrays.asList("memory")));

        SpeedCheck full = good();
        full.storageMb = 200;
        check("storage nearly full", full.advice().equals(Arrays.asList("storage")));

        SpeedCheck worst = good();
        worst.rssi = -80;
        worst.mhz = 2412;
        worst.mbps = 2;
        worst.freeMb = 100;
        check("worst first: Wi-Fi, band, speed, memory", worst.advice().equals(Arrays.asList("weak_wifi", "band", "slow", "memory")));

        SpeedCheck partly = good();
        partly.mbps = -1;
        check("the download failing but YouTube answering is not offline", partly.advice().equals(Arrays.asList("fine")));

        String line = worst.logLine();
        check("log line has the numbers", line.equals("speed check: wifi 2.4GHz -80dBm, 2.0 Mbit/s, 30 ms, memory 100/1500 MB, storage 3000 MB, weak_wifi,band,slow,memory"));

        System.out.println("SpeedCheckTest: " + passed + " passed, " + failed + " failed");
        if (failed > 0) System.exit(1);
    }
}
