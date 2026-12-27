package dev.alarmguard;

import java.util.Locale;

final class Match {
    static final String YOLINK = "com.yosmart.yolink";
    static final String INCLUDE = "leak, water detected, detected water, water alarm, flooding, water intrusion";
    static final String EXCLUDE = "no leak, no water, not detected, no longer, leak stopped, leak ended, restored, back to normal, returned to normal, normal state, is normal, is dry, sensor dry, dry water leak sensor, cleared, resolved, low battery, battery low, battery is low, offline, back online, is online, leak free, leak alert cancelled, alarm dismissed, leak recovered, leak has stopped, stopped leaking, leak is gone, water removed, water is gone, water has cleared, returns to normal, no more water, normal again, normal status, no leakage";
    static String clean(String text) {
        return text.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]+", " ").trim();
    }
    static boolean contains(String normalized, String phrases) {
        for (String phrase : phrases.split("[,\\n]")) {
            String term = clean(phrase);
            if (!term.isEmpty() && normalized.contains(term)) return true;
        }
        return false;
    }
    static boolean accepts(String message, String include, String exclude) {
        String value = clean(message);
        if (!contains(value, include)) return false;
        // Whole words for exceptions prevent "dry" from suppressing "laundry".
        String padded = " " + value + " ";
        for (String phrase : exclude.split("[,\\n]")) {
            String term = clean(phrase);
            if (!term.isEmpty() && padded.contains(" " + term + " ")) return false;
        }
        return true;
    }
}
