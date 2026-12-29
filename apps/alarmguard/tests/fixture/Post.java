package dev.guardfixture;
import android.app.*;
import android.content.*;
public class Post extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i) {
        NotificationManager n=c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel("fixture","Fixture",NotificationManager.IMPORTANCE_LOW));
        String msg=i.getStringExtra("msg");
        Notification.Builder b=new Notification.Builder(c,"fixture").setSmallIcon(android.R.drawable.ic_dialog_info)
             .setContentTitle("Fixture").setContentText(msg);
        if(i.getBooleanExtra("summary",false)) {
            b.setGroup("inbox").setGroupSummary(true)
                .setStyle(new Notification.InboxStyle().addLine("Unrelated message").addLine(msg));
        }
        n.notify(i.getIntExtra("id",20),b.build());
    }
}
