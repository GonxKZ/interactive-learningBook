import java.lang.management.ManagementFactory;
import java.util.function.IntToDoubleFunction;

public class Casos {
    record Vec(double x, double y) {
        Vec mas(Vec otro) {
            return new Vec(x + otro.x, y + otro.y);
        }
    }

    static Vec ultimo;

    // region: casos
    static double guarda(int cuantas) {
        double total = 0;
        for (int i = 0; i < cuantas; i++) {
            Vec v = new Vec(i, 1);
            ultimo = v;
            total += v.x;
        }
        return total;
    }

    static double elige(int cuantas) {
        double total = 0;
        for (int i = 0; i < cuantas; i++) {
            Vec v;
            if (i % 2 == 0) v = new Vec(i, 1);
            else v = new Vec(1, i);
            total += v.x;
        }
        return total;
    }

    static double arrastra(int cuantas) {
        Vec total = new Vec(0, 0);
        for (int i = 0; i < cuantas; i++) total = total.mas(new Vec(1, i));
        return total.x;
    }
    // endregion

    static final com.sun.management.ThreadMXBean MEDIDOR =
        (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    static void mide(String nombre, IntToDoubleFunction caso) {
        long primera = bytes(caso);
        for (int vez = 0; vez < 50; vez++) caso.applyAsDouble(10_000);
        System.out.println(nombre + "al principio " + primera + " bytes en cada vuelta, y al final " + bytes(caso));
    }

    static long bytes(IntToDoubleFunction caso) {
        long hilo = Thread.currentThread().threadId();
        long antes = MEDIDOR.getThreadAllocatedBytes(hilo);
        caso.applyAsDouble(10_000);
        return (MEDIDOR.getThreadAllocatedBytes(hilo) - antes) / 10_000;
    }

    public static void main(String[] args) {
        mide("guarda    ", cuantas -> guarda(cuantas));
        mide("elige     ", cuantas -> elige(cuantas));
        mide("arrastra  ", cuantas -> arrastra(cuantas));
    }
}
