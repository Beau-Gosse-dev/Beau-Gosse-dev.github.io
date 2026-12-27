package dev.alarmguard;

import android.app.Notification;
import android.content.ComponentName;
import android.os.*;
import android.service.notification.*;
import java.util.*;

public final class Listener extends NotificationListenerService {
    static boolean connected;
    static String preview = "", source = "";
    private final Map<String,Long> seen = new LinkedHashMap<>();

    @Override public void onListenerConnected() { connected = true; }
    @Override public void onListenerDisconnected() {
        connected = false;
        try { requestRebind(new ComponentName(this, Listener.class)); } catch (SecurityException ignored) {}
    }
    @Override public void onDestroy() { connected=false; super.onDestroy(); }

    @Override public void onNotificationPosted(StatusBarNotification event) {
        if (event==null || getPackageName().equals(event.getPackageName())) return;
        for (Rules.Rule r : Rules.get(this)) {
            if (!r.pkg.equals(event.getPackageName())) continue;
            Notification n = event.getNotification();
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY)!=0) return;
            Set<String> parts = new LinkedHashSet<>();
            Bundle extras = n.extras;
            for (String key : new String[]{Notification.EXTRA_TITLE, Notification.EXTRA_TEXT,
                    Notification.EXTRA_BIG_TEXT, Notification.EXTRA_SUB_TEXT, Notification.EXTRA_TITLE_BIG}) {
                CharSequence value = extras.getCharSequence(key);
                if (value!=null) parts.add(value.toString());
            }
            CharSequence[] lines = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if (lines!=null) for (CharSequence line:lines) if (line!=null) parts.add(line.toString());
            String message = String.join(" ", parts);
            if (message.isEmpty() && n.tickerText!=null) message=n.tickerText.toString();
            preview=message.substring(0,Math.min(message.length(),1024));
            source=r.pkg;
            if (!r.matches(message)) continue;
            long now=SystemClock.elapsedRealtime();
            String key=event.getKey()+"|"+message.hashCode();
            Long last=seen.get(key);
            if (last!=null && now-last<15000) return;
            if(seen.size()>=64) seen.remove(seen.keySet().iterator().next());
            seen.put(key,now);
            Alarm.start(this,r.label,false);
            return;
        }
    }
}
