import java.util.concurrent.atomic.AtomicInteger;

public class Arreglos {
    static volatile int volatil = 0;
    static final AtomicInteger atomico = new AtomicInteger();

    public static void main(String[] args) throws InterruptedException {
        var hilos = new Thread[4];
        for (int i = 0; i < 4; i++) {
            hilos[i] = new Thread(() -> {
                for (int n = 0; n < 1_000_000; n++) {
                    volatil++;
                    atomico.incrementAndGet();
                }
            });
            hilos[i].start();
        }
        for (var hilo : hilos) hilo.join();
        System.out.println("¿está entero con volatile? " + (volatil == 4_000_000));
        System.out.println("¿y con AtomicInteger? " + (atomico.get() == 4_000_000));
    }
}
