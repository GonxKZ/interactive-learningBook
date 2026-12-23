import java.lang.management.ManagementFactory;
import java.util.Random;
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

    static void llena(int n) {
        velocidades = new int[n];
        for (int i = 0; i < n; i++) velocidades[i] = i % 2000 - 999;
        var azar = new Random(2026);
        for (int i = n - 1; i > 0; i--) {
            int j = azar.nextInt(i + 1), v = velocidades[i];
            velocidades[i] = velocidades[j];
            velocidades[j] = v;
        }
    }

    static void informe(String cuando, int antes) {
        for (int i = 0; i < antes; i++) {
            pedidos(Pedidos::bucle); pedidos(Pedidos::objeto); pedidos(Pedidos::tuberia); pedidos(Pedidos::ordenada);
        }
        System.out.println(cuando);
        System.out.println("  bucle    " + pedidos(Pedidos::bucle) + " bytes");
        System.out.println("  objeto   " + pedidos(Pedidos::objeto) + " bytes");
        System.out.println("  tubería  " + pedidos(Pedidos::tuberia) + " bytes");
        System.out.println("  ordenada " + pedidos(Pedidos::ordenada) + " bytes");
    }

    public static void main(String[] args) {
        if (args.length == 0) {
            llena(2_000);
            informe("2000 velocidades", 1);
            llena(1_000_000);
            informe("1000000 de velocidades", 1);
        } else {
            llena(2_000);
            informe("2000 velocidades, tras 60000 llamadas a cada una", 60_000);
        }
    }
}
