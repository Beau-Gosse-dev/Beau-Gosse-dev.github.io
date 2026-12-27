package dev.alarmguard;

import android.graphics.Color;
import android.os.Bundle;
import android.view.*;
import android.widget.*;

public final class RingActivity extends Ui {
    private final Runnable refresh=new Runnable(){
        public void run(){
            if(!Alarm.ringing){finishAndRemoveTask();return;}
            if(!label.getText().toString().equals(Alarm.title)) render();
            Alarm.handler.postDelayed(this,300);
        }
    };
    private TextView label;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().setStatusBarColor(INK);
        getWindow().getDecorView().setSystemUiVisibility(0);
        if(!Alarm.ringing){finish();return;}
        render();
    }
    void render(){
        ScrollView sc=scroll(INK);LinearLayout root=box(false);sc.addView(root);
        pad(root,28,44);root.setGravity(Gravity.CENTER);
        int accent=Alarm.test?MINT:0xffffab8e;
        ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.drop);icon.setColorFilter(accent);
        root.addView(icon,dp(80),dp(80));
        line(root,"A L A R M G U A R D",14,accent,true,26).setGravity(Gravity.CENTER);
        label=line(root,Alarm.title,38,WHITE,true,20);label.setGravity(Gravity.CENTER);
        line(root,Alarm.test?"Test only. Sound stops after one minute.":"Check the original notification for details.",
            17,0xffc1d6d8,false,14).setGravity(Gravity.CENTER);
        TextView stop=action(root,"Dismiss alarm",INK,accent,58,()->{Alarm.stop(this);finishAndRemoveTask();});
        stop.setMinHeight(dp(70));stop.setTextSize(20);setContentView(sc);
    }
    @Override protected void onResume(){super.onResume();if(label!=null) refresh.run();}
    @Override protected void onPause(){Alarm.handler.removeCallbacks(refresh);super.onPause();}
}
