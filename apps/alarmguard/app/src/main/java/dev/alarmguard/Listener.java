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
    private final Urgent urgent = new Urgent();

    @Override public void onListenerConnected() { connected = true; }
    @Override public void onListenerDisconnected() {
        connected = false;
        try { requestRebind(new ComponentName(this, Listener.class)); } catch (SecurityException ignored) {}
    }
    @Override public void onDestroy() { connected=false; super.onDestroy(); }

    private static Set<String> parts(Notification n, boolean includeMessages) {
        Set<String> parts = new LinkedHashSet<>();
        if(n.extras!=null) {
            Bundle extras = n.extras;
            for (String key : new String[]{Notification.EXTRA_TITLE, Notification.EXTRA_TEXT,
                    Notification.EXTRA_BIG_TEXT, Notification.EXTRA_SUB_TEXT, Notification.EXTRA_TITLE_BIG}) {
                CharSequence value = extras.getCharSequence(key);
                if (value!=null) parts.add(value.toString());
            }
            CharSequence[] lines = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if (lines!=null) for (CharSequence line:lines) if (line!=null) parts.add(line.toString());
            if(includeMessages) {
                android.os.Parcelable[] messages=extras.getParcelableArray(Notification.EXTRA_MESSAGES);
                if(messages!=null) for(android.os.Parcelable item:messages) if(item instanceof Bundle) {
                    CharSequence value=((Bundle)item).getCharSequence("text");
                    if(value!=null) parts.add(value.toString());
                }
            }
        }
        if (parts.isEmpty() && n.tickerText!=null) parts.add(n.tickerText.toString());
        return parts;
    }
    @Override public void onNotificationPosted(StatusBarNotification event) {
        if (event==null || getPackageName().equals(event.getPackageName())) return;
        Notification n=event.getNotification();
        if(n==null) return;
        boolean summary=(n.flags & Notification.FLAG_GROUP_SUMMARY)!=0;
        // Universal exact phrase is processed for all source apps, including group summaries.
        // No nonmatching content from other apps is retained or transmitted.
        if(Rules.prefs(this).getBoolean("universalUrgent",true)) {
            Set<String> all=parts(n,true);
            Set<String> signatures=Urgent.signatures(all);
            if(!signatures.isEmpty()) {
                if(urgent.fresh(event.getPackageName(),event.getKey(),summary,signatures,SystemClock.elapsedRealtime())) {
                    // Retain only matching lines, never unrelated notifications in the same group.
                    List<String> matching=new ArrayList<>();
                    for(String field:all) for(String line:field.split("[\r\n]+"))
                        if(Urgent.matches(line)) matching.add(line);
                    String message=String.join("\n",matching);
                    preview=message.substring(0,Math.min(message.length(),1024));
                    source=event.getPackageName();
                    Alarm.start(this,"Urgent notification",false);
                }
                // Don't ring twice if a preexisting app rule also matches the universal phrase.
                return;
            }
        }
        // Preserve the original app-specific behavior, in particular YoLink restore exceptions.
        if(summary) return;
        for (Rules.Rule r : Rules.get(this)) {
            if (!r.pkg.equals(event.getPackageName())) continue;
            String message=String.join(" ",parts(n,false));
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
