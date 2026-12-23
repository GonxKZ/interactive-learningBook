import java.lang.management.ManagementFactory;
import java.util.function.LongSupplier;
import java.util.stream.IntStream;

public class Pedidos {
    static final com.sun.management.ThreadMXBean HILO =
        (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
    static int[] velocidades;

    // region: bucle
    static long bucle() {
        long suma = 0;
        for (int v : velocidades)
            if (v > 0) suma += (long) v * v;
        return suma;
    }
    // endregion

    // region: objeto
    static final class Energia {
        private long suma = 0;
        void mira(int v) { if (v > 0) suma += (long) v * v; }
        long suma() { return suma; }
    }

    static long objeto() {
        var energia = new Energia();
        for (int v : velocidades) energia.mira(v);
        return energia.suma();
    }
    // endregion

    // region: tuberia
    static long tuberia() {
        return IntStream.of(velocidades)
            .filter(v -> v > 0)
            .mapToLong(v -> (long) v * v)
            .sum();
    }
    // endregion

    // region: ordenada
    static long ordenada() {
        return IntStream.of(velocidades)
            .filter(v -> v > 0)
            .sorted()
            .mapToLong(v -> (long) v * v)
            .sum();
    }
    // endregion

    static long pedidos(LongSupplier cuenta) {
        long hilo = Thread.currentThread().threadId();
        long antes = HILO.getThreadAllocatedBytes(hilo);
        cuenta.getAsLong();
        return HILO.getThreadAllocatedBytes(hilo) - antes;
    }

    public static void main(String[] args) {
        for (int n : new int[] {2_000, 1_000_000}) {
            velocidades = new int[n];
            for (int i = 0; i < n; i++) velocidades[i] = i % 2000 - 999;
            pedidos(Pedidos::bucle); pedidos(Pedidos::objeto); pedidos(Pedidos::tuberia); pedidos(Pedidos::ordenada);
            System.out.println(n + " velocidades");
            System.out.println("  bucle    " + pedidos(Pedidos::bucle) + " bytes");
            System.out.println("  objeto   " + pedidos(Pedidos::objeto) + " bytes");
            System.out.println("  tubería  " + pedidos(Pedidos::tuberia) + " bytes");
            System.out.println("  ordenada " + pedidos(Pedidos::ordenada) + " bytes");
        }
    }
}
