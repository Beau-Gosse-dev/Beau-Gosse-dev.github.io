package dev.alarmguard;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.util.*;

public final class MainActivity extends Ui {
    private LinearLayout root;
    private ScrollView sc;
    private SharedPreferences prefs;
    private NotificationManager nm;
    private AudioManager audio;
    private TextView status, detail, testButton, listener, preview;
    private static long deadline;
    private static Runnable pending;
    private static PowerManager.WakeLock lock;
    private boolean visible, missingYoLink;
    private final Runnable poll=new Runnable(){
        public void run(){
            update();
            if(visible) Alarm.handler.postDelayed(this,500);
        }
    };
    @Override protected void onCreate(Bundle b){
        super.onCreate(b);
        prefs=Rules.prefs(this);
        nm=getSystemService(NotificationManager.class);audio=getSystemService(AudioManager.class);
        Alarm.channel(this);sc=scroll(PAPER);root=box(false);pad(root,20,24);sc.addView(root);setContentView(sc);
    }
    @Override protected void onResume(){
        super.onResume();visible=true; render();poll.run();
        if(Alarm.ringing) startActivity(Alarm.screen(this));
    }
    @Override protected void onPause(){
        visible=false;Alarm.handler.removeCallbacks(poll);super.onPause();
    }
    private LinearLayout card(){
        LinearLayout l=add(root,box(false),12);l.setBackground(bg(WHITE,20));pad(l,18,16);return l;
    }
    private void heading(String s){line(root,s,20,INK,true,24);}
    private TextView row(LinearLayout l,String s,String value,Runnable go) {
        LinearLayout r=add(l,box(true),0);r.setMinimumHeight(dp(51));r.setFocusable(true);
        r.setOnClickListener(v->go.run());grow(line(r,s,16,INK,true,0));
        TextView state=line(r,value,14,TEAL,true,0);state.setMaxWidth(dp(140));state.setGravity(Gravity.END);
        line(r,"  ›",23,MUTED,false,0);
        return state;
    }
    private void divider(LinearLayout l){View v=add(l,new View(this),0);v.getLayoutParams().height=dp(1);v.setBackgroundColor(PAPER);}
    private boolean allowed(){return nm.isNotificationListenerAccessGranted(new ComponentName(this,Listener.class));}
    private boolean full(){return Build.VERSION.SDK_INT<34 || nm.canUseFullScreenIntent();}
    private boolean post(){return nm.areNotificationsEnabled() && nm.getNotificationChannel(Alarm.CHANNEL).getImportance()>=NotificationManager.IMPORTANCE_HIGH;}
    private int volume(){return audio.getStreamVolume(AudioManager.STREAM_ALARM);}
    private void update(){
        boolean ready=Listener.connected && allowed() && post() && volume()>0 && (prefs.getBoolean("universalUrgent",true) || !Rules.get(this).isEmpty()) && !missingYoLink;
        listener.setText(Listener.connected?"Connected":allowed()?"Waiting":"Enable");
        status.setText(Alarm.ringing?"Alarm active":ready?"Listening":"Setup needed");
        detail.setText(Alarm.ringing?"Open the alarm to dismiss it.":!allowed()?"Enable notification access to detect alerts.":
            !Listener.connected?"Waiting for Android to connect.":!post()?"Allow high-priority alarm notifications.":
            volume()==0?"Alarm volume is muted.":!prefs.getBoolean("universalUrgent",true)&&Rules.get(this).isEmpty()?"Add an alarm rule.":
            missingYoLink?"YoLink isn't installed in this profile. Install it and enable its push alerts.":
            !full()?"Full-screen alerts are off. Use the notification to dismiss.":"Check your overnight settings with a locked-screen test.");
        long seconds=Math.max(0,(deadline-SystemClock.elapsedRealtime()+999)/1000);
        testButton.setText(Alarm.ringing?"Open alarm":pending==null?"Test alarm in 10 seconds":"Cancel test  ·  "+seconds+"s");
        String text=Listener.preview;
        if(text.isEmpty()) preview.setText("No preview yet. Trigger a real alert with the source app in the background.");
        else {
            boolean match=prefs.getBoolean("universalUrgent",true)&&Urgent.matches(text);
            for(Rules.Rule rule:Rules.get(this)) if(rule.pkg.equals(Listener.source)&&rule.matches(text)) match=true;
            String value=(match?"Matches current rules":"No match")+"  ·  "+Listener.source+"\n\n"+text;
            if(!value.contentEquals(preview.getText())) preview.setText(value);
        }
    }
    private void render(){
        root.removeAllViews();
        missingYoLink=false;
        for(Rules.Rule r : Rules.get(this)) {
            if(Match.YOLINK.equals(r.pkg)) {
                try { missingYoLink=!getPackageManager().getApplicationInfo(r.pkg,0).enabled; }
                catch(PackageManager.NameNotFoundException e) { missingYoLink=true; }
            }
        }
        LinearLayout brand=add(root,box(true),0);ImageView logo=new ImageView(this);
        logo.setImageResource(R.drawable.brand);brand.addView(logo,dp(38),dp(38));
        line(brand,"  AlarmGuard",24,INK,true,0);
        LinearLayout hero=card();hero.setBackground(bg(INK,24));pad(hero,21,21);
        line(hero,"ALARM MONITOR",12,MINT,true,0).setLetterSpacing(.13f);
        status=line(hero,"",31,WHITE,true,8);detail=line(hero,"",15,0xffccdedf,false,6);
        testButton=action(hero,"",INK,MINT,18,this::test);
        heading("Overnight setup");
        LinearLayout setup=card();
        listener=row(setup,"Notification access","",this::listenerHelp);
        divider(setup);row(setup,"Alarm notifications",post()?"Allowed":"Enable",this::permissions);
        if(Build.VERSION.SDK_INT>=34) {
            divider(setup);row(setup,"Full-screen alarm",full()?"Allowed":"Enable",()->
                settings(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,Uri.parse("package:"+getPackageName()))));
        }
        divider(setup);row(setup,"Alarm volume",volume()+" / "+audio.getStreamMaxVolume(AudioManager.STREAM_ALARM),
                ()->settings(new Intent(Settings.ACTION_SOUND_SETTINGS)));
        divider(setup);row(setup,"Bedtime & DND","Review",this::modes);
        line(setup,"Allow alarms in both modes. Enable YoLink push alerts and test the sensor with your screen locked.",14,MUTED,false,6);
        heading("Alarm rules");
        LinearLayout rules=card();
        Switch universal=add(rules,new Switch(this),4);
        universal.setText("Universal urgent alerts");universal.setTextColor(INK);
        universal.setTextSize(16);universal.setChecked(prefs.getBoolean("universalUrgent",true));
        universal.setOnCheckedChangeListener((v,on)->{prefs.edit().putBoolean("universalUrgent",on).apply();update();});
        line(rules,Urgent.PHRASE,16,TEAL,true,4);
        line(rules,"Ring for this phrase from any app, including grouped notifications. Matching stays on this phone.",14,MUTED,false,8);
        divider(rules);
        List<Rules.Rule> all=Rules.get(this);
        for(int i=0;i<all.size();i++){
            int index=i;Rules.Rule r=all.get(i);
            row(rules,r.label,"Edit",()->edit(index,r));
            TextView phrases=line(rules,r.yes,14,MUTED,false,0);phrases.setMaxLines(2);
            phrases.setEllipsize(android.text.TextUtils.TruncateAt.END);
        }
        action(rules,"+  Add app rule",TEAL,SOFT,14,this::choose);
        LinearLayout latest=card();
        row(latest,"Last notification","Clear",()->{Listener.preview="";Listener.source="";update();});
        preview=line(latest,"",14,MUTED,false,0);preview.setTextIsSelectable(true);
        line(latest,"Only matching universal alerts or monitored apps appear here. Preview stays in memory.",13,MUTED,false,10);
        heading("Sound & vibration");
        LinearLayout sound=card();
        row(sound,"Alarm tone",prefs.contains("tone")?"Custom":"Two-tone",this::tone);
        divider(sound);
        Switch sw=add(sound,new Switch(this),4);sw.setText("Vibrate");sw.setTextColor(INK);sw.setTextSize(16);
        sw.setMinHeight(dp(48));sw.setChecked(prefs.getBoolean("vibrate",true));
        sw.setOnCheckedChangeListener((v,on)->prefs.edit().putBoolean("vibrate",on).apply());
        heading("Recent alarms");
        LinearLayout history=card();
        line(history,prefs.getString("history","No alarms yet."),14,MUTED,false,0).setLineSpacing(dp(7),1);
        if(prefs.contains("history"))action(history,"Clear history",TEAL,SOFT,12,()->{prefs.edit().remove("history").apply();render();});
        line(root,"AlarmGuard 1.1   •   On-device only",13,MUTED,false,24).setGravity(Gravity.CENTER);
        update();
    }
    private void settings(Intent i){
        try{startActivity(i);}catch(ActivityNotFoundException | SecurityException e){
            toast("Open Android Settings and search for this option.");}
    }
    private void listenerHelp(){
        new AlertDialog.Builder(this).setTitle("Notification access")
            .setMessage("Android grants broad access. AlarmGuard checks notifications for the universal urgent phrase if enabled, and your existing app-specific rules. Unrelated notification contents are not retained. It has no internet permission.\n\nChoose AlarmGuard and allow access. If Android restricts it, review App info → ⋮ → Allow restricted settings first.")
            .setPositiveButton("Open settings",(d,w)->settings(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)))
            .setNegativeButton("Cancel",null).show();
    }
    private void permissions(){
        if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
            && !prefs.getBoolean("asked",false)){
            prefs.edit().putBoolean("asked",true).apply();
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},3);return;
        }
        settings(new Intent(nm.areNotificationsEnabled()?Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS:Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID,Alarm.CHANNEL));
    }
    private void modes(){
        new AlertDialog.Builder(this).setTitle("Check both modes")
            .setMessage("In Bedtime and Do Not Disturb, allow alarms. Allow AlarmGuard for the on-screen controls. Leave other apps as they are.\n\nEnable YoLink push alerts in Alarm Strategies. Email and text alerts alone do not trigger the default rule.")
            .setPositiveButton("Open settings",(d,w)->settings(new Intent("android.settings.ZEN_MODE_SETTINGS")))
            .setNegativeButton("Done",null).show();
    }
    private static void cancelTest(){
        if(pending!=null) Alarm.handler.removeCallbacks(pending);
        pending=null;if(lock!=null && lock.isHeld()) lock.release();lock=null;
    }
    private void test(){
        if(Alarm.ringing){startActivity(Alarm.screen(this));return;}
        if(pending!=null){cancelTest();update();return;}
        if(!post()){toast("Allow alarm notifications first.");permissions();return;}
        if(volume()==0){toast("Raise alarm volume before testing.");settings(new Intent(Settings.ACTION_SOUND_SETTINGS));return;}
        Context c=getApplicationContext();
        lock=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"AlarmGuard:test");
        lock.acquire(15000);deadline=SystemClock.elapsedRealtime()+10000;
        pending=()->{
            Alarm.start(c,"Test",true);cancelTest();
            if(visible && Alarm.test) startActivity(Alarm.screen(this));
        };
        Alarm.handler.postDelayed(pending,10000);
        toast("Lock the phone now. Test stops after one minute.");update();
    }
    private void tone(){
        new AlertDialog.Builder(this).setTitle("Alarm tone").setItems(new String[]{"Built-in two-tone","Choose system alarm"},(d,i)->{
            if(i==0){prefs.edit().remove("tone").apply();render();return;}
            try {startActivityForResult(new Intent(RingtoneManager.ACTION_RINGTONE_PICKER)
                .putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE,RingtoneManager.TYPE_ALARM)
                .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT,false),4);}
            catch(ActivityNotFoundException e){toast("System tone picker unavailable.");}
        }).show();
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==4 && result==RESULT_OK && data!=null){
            Uri uri=data.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
            if(uri!=null) prefs.edit().putString("tone",uri.toString()).apply();
        }
    }
    private void choose(){
        PackageManager pm=getPackageManager();
        Map<String,String> names=new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        names.put("YoLink\n"+Match.YOLINK,Match.YOLINK);
        for(ResolveInfo ri:pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0)){
            String pkg=ri.activityInfo.packageName;
            if(!pkg.equals(getPackageName())) names.put(ri.loadLabel(pm)+"\n"+pkg,pkg);
        }
        String[] labels=names.keySet().toArray(new String[0]);
        new AlertDialog.Builder(this).setTitle("Choose an app").setItems(labels,(d,i)->{
            String pkg=names.get(labels[i]);boolean yolink=Match.YOLINK.equals(pkg);
            edit(-1,new Rules.Rule(pkg,labels[i].split("\n")[0],yolink?Match.INCLUDE:"",yolink?Match.EXCLUDE:""));
        }).show();
    }
    private EditText field(LinearLayout l,String label,String value){
        line(l,label,14,TEAL,true,16);
        EditText e=add(l,new EditText(this),3);e.setTextSize(16);e.setText(value);e.setMaxLines(5);return e;
    }
    private void edit(int index,Rules.Rule r){
        ScrollView wrap=new ScrollView(this);LinearLayout form=box(false);pad(form,22,10);wrap.addView(form);
        line(form,r.pkg,13,MUTED,false,0);
        line(form,"Separate phrases with commas. Triggers can match part of a word. Exceptions match whole words and take priority.",14,MUTED,false,12);
        EditText yes=field(form,"Ring for any of these",r.yes),no=field(form,"Ignore any of these",r.no);
        if(r.pkg.equals(Match.YOLINK))action(form,"Restore YoLink phrases",TEAL,SOFT,12,()->{yes.setText(Match.INCLUDE);no.setText(Match.EXCLUDE);});
        List<Rules.Rule> current=Rules.get(this);
        AlertDialog.Builder b=new AlertDialog.Builder(this).setTitle(r.label).setView(wrap)
            .setNegativeButton("Cancel",null).setPositiveButton("Save",null);
        if(index>=0)b.setNeutralButton("Delete",(d,w)->new AlertDialog.Builder(this)
            .setMessage("Delete this alarm rule?").setNegativeButton("Cancel",null)
            .setPositiveButton("Delete",(a,k)->{current.remove(index);Rules.save(this,current);Listener.preview="";render();}).show());
        AlertDialog dialog=b.show();
        dialog.getButton(-1).setOnClickListener(v->{
            String triggers=yes.getText().toString().trim();
            if(Match.clean(triggers).isEmpty()){yes.setError("Enter at least one phrase");return;}
            Rules.Rule rule=new Rules.Rule(r.pkg,r.label,triggers,no.getText().toString().trim());
            if(index<0)current.add(rule);else current.set(index,rule);
            Rules.save(this,current);dialog.dismiss();render();
        });
    }
}
