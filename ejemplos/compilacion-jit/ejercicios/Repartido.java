import java.lang.management.ManagementFactory;

public class Repartido {
    record Vec(double x, double y) {
        // region: mas
        Vec mas(Vec otro) {
            comprueba(x);
            comprueba(y);
            comprueba(otro.x);
            comprueba(otro.y);
            return new Vec(x + otro.x, y + otro.y);
        }

        static void comprueba(double numero) {
            if (!(Math.abs(numero) <= 1e100)) throw new IllegalArgumentException("no se puede sumar " + numero);
        }
        // endregion
    }

    static double suma(int cuantas) {
        double total = 0;
        for (int i = 0; i < cuantas; i++) {
            Vec los2 = new Vec(i, 1).mas(new Vec(1, i));
            total += los2.x * los2.y;
        }
        return total;
    }

    public static void main(String[] args) {
        var medidor = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        long hilo = Thread.currentThread().threadId();
        double total = 0;
        for (int vez = 0; vez < 50; vez++) total += suma(10_000);
        long antes = medidor.getThreadAllocatedBytes(hilo);
        total += suma(10_000);
        System.out.println((medidor.getThreadAllocatedBytes(hilo) - antes) / 10_000 + " bytes en cada vuelta");
        System.out.println(total);
    }
}
