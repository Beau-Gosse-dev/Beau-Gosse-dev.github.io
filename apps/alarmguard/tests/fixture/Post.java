package dev.guardfixture;
import android.app.*;
import android.content.*;
public class Post extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i) {
        NotificationManager n=c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel("fixture","Fixture",NotificationManager.IMPORTANCE_LOW));
        n.notify(20,new Notification.Builder(c,"fixture").setSmallIcon(android.R.drawable.ic_dialog_info)
             .setContentTitle("Basement").setContentText(i.getStringExtra("msg")).build());
    }
}
