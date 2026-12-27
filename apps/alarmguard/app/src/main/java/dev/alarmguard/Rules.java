package dev.alarmguard;

import android.content.*;
import org.json.*;
import java.util.*;

final class Rules {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("guard", Context.MODE_PRIVATE); }
    static final class Rule {
        final String pkg, label, yes, no;
        Rule(String p, String l, String y, String n) {pkg=p; label=l; yes=y; no=n;}
        boolean matches(String msg) { return Match.accepts(msg, yes, no); }
    }
    static List<Rule> get(Context c) {
        List<Rule> result = new ArrayList<>();
        String stored = prefs(c).getString("rules", null);
        if (stored == null) {
            result.add(new Rule(Match.YOLINK, "YoLink", Match.INCLUDE, Match.EXCLUDE));
            return result;
        }
        try {
            JSONArray all = new JSONArray(stored);
            for (int i=0;i<all.length();i++) {
                JSONArray r = all.getJSONArray(i);
                result.add(new Rule(r.getString(0), r.getString(1), r.getString(2), r.getString(3)));
            }
        } catch (JSONException e) { throw new IllegalStateException(e); }
        return result;
    }
    static void save(Context c, List<Rule> rules) {
        JSONArray out = new JSONArray();
        for (Rule r : rules) out.put(new JSONArray().put(r.pkg).put(r.label).put(r.yes).put(r.no));
        prefs(c).edit().putString("rules", out.toString()).apply();
    }
    static void record(Context c,String label) {
        SharedPreferences p = prefs(c);
        String t = java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM,
                java.text.DateFormat.SHORT).format(new Date());
        String[] old = p.getString("history","").split("\n");
        StringBuilder log = new StringBuilder(t).append("   ·   ").append(label.replace('\n',' '));
        for (int i=0;i<Math.min(19,old.length);i++) if(!old[i].isEmpty()) log.append("\n").append(old[i]);
        p.edit().putString("history", log.toString()).apply();
    }
}
