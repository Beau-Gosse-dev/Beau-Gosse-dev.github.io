package dev.alarmguard;

public final class MatchTests {
    static int checks;
    static void check(String s,boolean expected){
        checks++;
        if (Match.accepts(s,Match.INCLUDE,Match.EXCLUDE)!=expected) throw new AssertionError(s);
    }
    public static void main(String[] args) {
        for(String s : new String[]{"Basement Water Leak Sensor is leaking","Leak detected!", "FLOODING",
                "Water\ndetected", "Detected WATER", "Water-leak alarm","Kitchen leak", "Laundry leak detected", "Dryer leak detected", "Dry basement leak detected"}) check(s,true);
        for(String s : new String[]{"Dry water leak sensor", "Leak stopped", "Water leak sensor back online",
                "Water leak sensor is offline", "Water Leak Sensor low battery", "Water leak restored",
                "Water leak sensor is normal","No water detected","Leak cleared","No longer leaking",
                "No Leak", "Water leak sensor is dry", "Leak sensor dry", "Stopped leaking", "Laundry leak sensor battery is low", "Water not detected", "door opened",""}) check(s,false);
        if(Match.accepts("Water"," , ,","") || !Match.accepts("Sump high","high, overflow","okay"))
            throw new AssertionError("Custom phrases");
        System.out.println((checks+2)+" matcher checks passed");
    }
}
