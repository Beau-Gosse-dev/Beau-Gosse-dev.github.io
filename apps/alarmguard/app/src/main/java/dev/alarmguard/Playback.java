package dev.alarmguard;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

public final class Playback extends Service {
    @Override public IBinder onBind(Intent i) {return null;}
    @Override public int onStartCommand(Intent i,int flags,int id) {
        if(!Alarm.ringing) {stopSelf();return START_NOT_STICKY;}
        try { startForeground(Alarm.ID,Alarm.active); }
        catch (RuntimeException e) { android.util.Log.w("AlarmGuard","Foreground unavailable",e); stopSelf(); }
        return START_NOT_STICKY;
    }
}
