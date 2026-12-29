package dev.alarmguard;
import java.util.*;
public final class UrgentTests {
    static void check(boolean value,String msg){if(!value)throw new AssertionError(msg);}
    static Set<String> sig(String... fields){return Urgent.signatures(Arrays.asList(fields));}
    public static void main(String[] args){
        check(Urgent.matches("ChatGPT urgent alert — nozzle"),"case");
        check(!Urgent.matches("ChatGPT normal update"),"nonmatch");
        check(sig("Unrelated sensitive data","ChatGPT URGENT ALERT — print stalled").size()==1,"only matching lines");
        Urgent d=new Urgent();
        check(d.fresh("gmail","group",true,sig("2 emails","me CHATGPT URGENT ALERT — TEST 1"),1000),"summary rings");
        check(!d.fresh("gmail","child",false,sig("CHATGPT URGENT ALERT — TEST 1"),1100),"summary/child duplicate");
        check(!d.fresh("gmail","group",true,sig("Other email","me CHATGPT URGENT ALERT — TEST 1"),60000),"old group no ring");
        check(d.fresh("gmail","group",true,sig("CHATGPT URGENT ALERT — TEST 1","CHATGPT URGENT ALERT — TEST 2"),60010),"new alert in group");
        check(d.fresh("unconfigured","child",false,sig("CHATGPT URGENT ALERT — TEST 1"),60011),"any app");
        check(!d.fresh("unconfigured","child",false,sig("CHATGPT URGENT ALERT — TEST 1"),60012),"duplicate");
        check(d.fresh("unconfigured","different",false,sig("CHATGPT URGENT ALERT — TEST 1"),95000),"new standalone notification");
        System.out.println("10 universal alert checks passed");
    }
}
