import java.lang.management.ManagementFactory;
import java.time.Duration;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/** Cien mil hilos virtuales duermen un segundo a la vez. */
public class CienMil {
    public static void main(String[] args) throws Exception {
        var delSistema = ManagementFactory.getThreadMXBean();
        // region: cienmil
        var hechos = new AtomicInteger();
        long empieza = System.nanoTime();
        try (var tareas = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 100_000; i++) {
                tareas.submit(() -> {
                    Thread.sleep(Duration.ofSeconds(1));
                    return hechos.incrementAndGet();
                });
            }
        }
        double tardan = (System.nanoTime() - empieza) / 1e9;
        // endregion
        System.out.println(hechos + " hilos han dormido un segundo cada uno");
        System.out.println("¿todo en menos de diez segundos? " + (tardan < 10));
        System.out.println("hilos del sistema que ha llegado a haber: " + delSistema.getPeakThreadCount());
    }
}
