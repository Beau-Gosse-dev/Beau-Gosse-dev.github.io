package dev.alarmguard;

import android.app.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.view.*;
import android.widget.*;
import android.os.*;

abstract class Ui extends Activity {
    static final int INK=0xff112f37, MUTED=0xff4d656b, TEAL=0xff006e60, MINT=0xff77edcb,
        PAPER=0xfff2f6f6, WHITE=Color.WHITE, SOFT=0xffdcf4ec, AMBER=0xff94540b;
    int dp(int i){return Math.round(i*getResources().getDisplayMetrics().density);}
    LinearLayout box(boolean row){
        LinearLayout l=new LinearLayout(this);
        l.setOrientation(row?0:1); l.setGravity(row?Gravity.CENTER_VERTICAL:Gravity.START); return l;
    }
    void pad(View v,int x,int y){ v.setPadding(dp(x),dp(y),dp(x),dp(y)); }
    GradientDrawable bg(int color,int radius){
        GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(radius));return g;
    }
    <T extends View>T add(LinearLayout parent,T item,int top){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(parent.getOrientation()==0?-2:-1,-2);
        p.topMargin=dp(top);parent.addView(item,p);return item;
    }
    void grow(View v){v.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));}
    TextView line(LinearLayout l,String s,int size,int color,boolean bold,int top){
        TextView v=add(l,new TextView(this),top);v.setText(s);v.setTextColor(color);v.setTextSize(size);
        v.setIncludeFontPadding(false);v.setLineSpacing(dp(2),1);
        if(bold) v.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));return v;
    }
    TextView action(LinearLayout l,String s,int color,int fill,int top,Runnable fn){
        TextView v=line(l,s,16,color,true,top); pad(v,16,13);v.setMinHeight(dp(48));v.setGravity(Gravity.CENTER);
        v.setBackground(new RippleDrawable(android.content.res.ColorStateList.valueOf(0x3000897b),bg(fill,14),null));
        v.setOnClickListener(t->fn.run());v.setFocusable(true);return v;
    }
    ScrollView scroll(int color){
        ScrollView sc=new ScrollView(this);sc.setFillViewport(true);sc.setBackgroundColor(color);
        sc.setOnApplyWindowInsetsListener((v,i)->{
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),
                    i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
        return sc;
    }
    void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
}
