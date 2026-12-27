package dev.alarmguard;

import android.app.*;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.util.Log;

final class Alarm {
    static final int ID=104;
    static final String CHANNEL="alarms";
    static final Handler handler=new Handler(Looper.getMainLooper());
    static boolean ringing, test;
    static String title;
    static int token;
    static Notification active;
    static PowerManager.WakeLock wake;
    private static AudioTrack track;
    private static MediaPlayer player;
    private static Vibrator vibration;
    private static final AudioAttributes ATTR=new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();

    static void channel(Context c) {
        NotificationChannel ch=new NotificationChannel(CHANNEL,"Ringing alarms",NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Shows the alarm and its dismiss button. AlarmGuard plays the looping sound.");
        ch.setSound(null,null);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }
    static Intent screen(Context c) {
        return new Intent(c,RingActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }
    static void start(Context context,String label,boolean isTest) {
        Context c=context.getApplicationContext();
        if (ringing && (isTest || !test)) {
            if (!isTest) Rules.record(c,label);
            return;
        }
        if (ringing) stop(c);
        ringing=true; test=isTest; title=isTest?"Test alarm":label+" alert";
        int id=++token;
        Rules.record(c,isTest?"Test alarm":label);
        channel(c);
        int flags=PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent open=PendingIntent.getActivity(c,0,screen(c),flags);
        PendingIntent dismiss=PendingIntent.getBroadcast(c,id,new Intent(c,Dismiss.class).putExtra("id",id),flags);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        Notification.Builder b=new Notification.Builder(c,CHANNEL)
            .setContentTitle(title).setContentText(isTest?"This is a drill.":"Check the original notification for details.")
            .setSmallIcon(R.drawable.drop).setCategory(Notification.CATEGORY_ALARM)
            .setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(open).setDeleteIntent(dismiss)
            .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,"Dismiss",dismiss).build());
        if(Build.VERSION.SDK_INT>=31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        if(Build.VERSION.SDK_INT<34 || nm.canUseFullScreenIntent()) b.setFullScreenIntent(open,true);
        active=b.build();
        wake=c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"AlarmGuard:ring");
        wake.acquire(60*60*1000L);
        // Keep playback in the system-bound listener process even if background service startup is denied.
        try { nm.notify(ID,active); } catch (RuntimeException e) { Log.w("AlarmGuard","Notification unavailable",e); }
        try { c.startForegroundService(new Intent(c,Playback.class)); }
        catch(RuntimeException e) { Log.w("AlarmGuard","Using bound listener for audio",e); }
        sound(c);
        if(Rules.prefs(c).getBoolean("vibrate",true)) {
            vibration=c.getSystemService(Vibrator.class);
            try { vibration.vibrate(VibrationEffect.createWaveform(new long[]{0,550,220,550,700},0),ATTR); }
            catch(RuntimeException e) {Log.w("AlarmGuard","No vibration",e);}
        }
        if (isTest) handler.postDelayed(()->{if (token==id && ringing) stop(c);},60000);
    }
    private static void sound(Context c) {
        String custom=Rules.prefs(c).getString("tone",null);
        if(custom!=null) {
            try {
                player=new MediaPlayer();
                player.setAudioAttributes(ATTR);
                player.setDataSource(c,Uri.parse(custom));
                player.setLooping(true);
                player.setOnErrorListener((p,what,extra)->{
                    if(ringing && player==p) {p.release();player=null; siren();}
                    return true;
                });
                player.prepare();
                player.start();
                return;
            } catch(Exception e) { if(player!=null) player.release(); player=null; }
        }
        siren();
    }
    private static void siren() {
        try {
            final int rate=24000;
            short[] pcm=new short[rate*2];
            for (int i=0;i<pcm.length;i++) {
                double t=i/(double)rate;
                if(t>=1.6) break;
                double beat=t%0.4, hz=(int)(t/0.4)%2==0?880:1175;
                double gain=Math.min(1,Math.min(beat,0.4-beat)*80);
                pcm[i]=(short)(gain*(20500*Math.sin(2*Math.PI*hz*t)+4800*Math.sin(4*Math.PI*hz*t)));
            }
            track=new AudioTrack.Builder().setAudioAttributes(ATTR)
                .setAudioFormat(new AudioFormat.Builder().setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                .setEncoding(AudioFormat.ENCODING_PCM_16BIT).build()).setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(pcm.length*2).build();
            if (track.write(pcm,0,pcm.length)!=pcm.length || track.setLoopPoints(0,pcm.length,-1)!=AudioTrack.SUCCESS)
                throw new IllegalStateException("Loop unavailable");
            track.play();
        } catch(RuntimeException e) {Log.e("AlarmGuard","Tone playback failed",e);}
    }
    static void stop(Context c) {
        if(!ringing) return;
        ringing=false;
        if(track!=null) {track.release();track=null;}
        if(player!=null) {player.release();player=null;}
        if(vibration!=null) {vibration.cancel();vibration=null;}
        if(wake!=null && wake.isHeld()) wake.release();
        wake=null; active=null;
        c.stopService(new Intent(c,Playback.class));
        c.getSystemService(NotificationManager.class).cancel(ID);
    }
}
