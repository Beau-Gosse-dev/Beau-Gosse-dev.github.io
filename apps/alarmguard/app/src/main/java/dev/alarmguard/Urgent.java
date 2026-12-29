package dev.alarmguard;

import java.util.*;

// In-memory event deduplication. Only text containing the universal phrase is retained.
final class Urgent {
    static final String PHRASE = "CHATGPT URGENT ALERT";
    private static final String NORMAL = Match.clean(PHRASE);
    private static final long SUMMARY_WINDOW = 24L * 60 * 60 * 1000;
    private static final long CROSS_WINDOW = 30000;
    private static final int MAX = 256;
    private static final class Seen {
        final String pkg, key, signature;
        final boolean summary;
        final long time;
        Seen(String p, String k, String s, boolean g, long t) {
            pkg=p; key=k; signature=s; summary=g; time=t;
        }
    }
    private final List<Seen> seen = new ArrayList<>();

    static boolean matches(String text) {
        return text != null && Match.clean(text).contains(NORMAL);
    }
    static Set<String> signatures(Collection<String> fields) {
        Set<String> out=new LinkedHashSet<>();
        for (String field : fields) {
            if (field==null) continue;
            for (String line : field.split("[\r\n]+")) {
                String value=Match.clean(line);
                int index=value.indexOf(NORMAL);
                if(index>=0) out.add(value.substring(index, Math.min(value.length(),index+240)).trim());
            }
        }
        return out;
    }
    private static boolean same(String a,String b) {
        if(a.equals(b)) return true;
        // A summary may omit the body. Do not equate a bare keyword to an unrelated alert.
        String shorter=a.length()<b.length()?a:b, longer=a.length()<b.length()?b:a;
        return shorter.length()>NORMAL.length() && longer.startsWith(shorter+" ");
    }
    boolean fresh(String pkg,String key,boolean summary,Set<String> candidates,long time) {
        seen.removeIf(s->time-s.time>SUMMARY_WINDOW);
        boolean fresh=false;
        for (String sig:candidates) {
            boolean duplicate=false;
            for(Seen s:seen) {
                if(!pkg.equals(s.pkg)||!same(sig,s.signature)) continue;
                if(summary || (s.summary && time-s.time<CROSS_WINDOW)
                        || (key.equals(s.key) && time-s.time<CROSS_WINDOW)) {
                    duplicate=true;break;
                }
            }
            if(!duplicate) {
                fresh=true;
                seen.add(new Seen(pkg,key,sig,summary,time));
            }
            while(seen.size()>MAX) seen.remove(0);
        }
        return fresh;
    }
}
