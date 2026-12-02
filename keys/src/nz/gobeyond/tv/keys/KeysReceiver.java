package nz.gobeyond.tv.keys;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Beyond TV's button choices arrive here (only from an app signed with its key: the receiver's permission). */
public class KeysReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if ("nz.gobeyond.tv.keys.SET".equals(intent.getAction())) Choices.save(context, intent.getStringExtra("keys"));
    }
}
