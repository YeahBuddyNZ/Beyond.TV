package nz.gobeyond.tv.keys;

import android.content.Context;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

import nz.gobeyond.tv.RemoteKeyCodes;

/** What each button opens, as Beyond TV last sent it: one "key=package" a line in a tiny file. */
final class Choices {
    private Choices() {}

    private static final Pattern LINE = Pattern.compile("\\d{1,7}=[A-Za-z0-9_.]{0,200}");
    private static final int[] KEYS = RemoteKeyCodes.KEYS;
    private static final String[] apps = new String[KEYS.length];   // null = the default
    private static long stamp = Long.MIN_VALUE;

    private static File file(Context c) {
        return new File(c.getFilesDir(), "keys.txt");
    }

    /** Keeps only well-formed lines, written all or nothing. */
    static boolean save(Context c, String text) {
        if (text == null || text.length() > 4096) return false;
        StringBuilder sb = new StringBuilder();
        for (String line : text.split("\n")) if (LINE.matcher(line).matches()) sb.append(line).append('\n');
        File tmp = new File(c.getFilesDir(), "keys.tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(sb.toString().getBytes(StandardCharsets.UTF_8));
            out.getFD().sync();
        } catch (IOException e) {
            //noinspection ResultOfMethodCallIgnored
            tmp.delete();
            return false;
        }
        return tmp.renameTo(file(c));
    }

    /** Package the key opens ("" = nothing). Read again only when the file changes, so a key costs one stat. */
    static String app(Context c, int keyCode) {
        synchronized (apps) {
            File f = file(c);
            long now = f.lastModified() * 31 + f.length();
            if (now != stamp) {
                stamp = now;
                java.util.Arrays.fill(apps, null);
                if (now != 0) {
                    try (BufferedReader r = new BufferedReader(new FileReader(f))) {
                        String line;
                        while ((line = r.readLine()) != null) {
                            for (int i = 0; i < KEYS.length; i++) {
                                String prefix = KEYS[i] + "=";
                                if (line.startsWith(prefix)) apps[i] = line.substring(prefix.length());
                            }
                        }
                    } catch (IOException ignored) {
                    }
                }
            }
            for (int i = 0; i < KEYS.length; i++) if (KEYS[i] == keyCode && apps[i] != null) return apps[i];
            return RemoteKeyCodes.defaultApp(keyCode);
        }
    }
}
