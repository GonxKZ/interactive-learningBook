import com.sun.management.HotSpotDiagnosticMXBean;
import java.lang.management.ManagementFactory;

public class Raices {
    // region: raices
    record Marca(String donde) {}

    static Marca enUnaStatic = new Marca("en una static");

    static void trabaja() throws Exception {
        Marca enUnaVariable = new Marca("en una variable de otro hilo");
        synchronized (enUnaVariable) {
            enUnaVariable.wait();
        }
    }
    // endregion

    public static void main(String[] args) throws Exception {
        Thread otro = new Thread(() -> {
            try {
                trabaja();
            } catch (Exception parado) {
                System.out.println(parado);
            }
        });
        otro.setDaemon(true);
        otro.start();
        while (otro.getState() != Thread.State.WAITING) Thread.sleep(10);
        ManagementFactory.getPlatformMXBean(HotSpotDiagnosticMXBean.class).dumpHeap(args[0], true);
    }
}
