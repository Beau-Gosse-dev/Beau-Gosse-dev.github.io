package dev.alarmguard;

import android.content.*;

public final class Dismiss extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i) {
        if (i.getIntExtra("id",-1)==Alarm.token) Alarm.stop(c);
    }
}
