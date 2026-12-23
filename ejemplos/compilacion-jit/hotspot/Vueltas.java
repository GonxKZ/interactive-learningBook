import java.lang.management.ManagementFactory;

public class Vueltas {
    // region: vec
    record Vec(double x, double y) {
        Vec mas(Vec otro) {
            return new Vec(x + otro.x, y + otro.y);
        }
    }

    static double suma(int cuantas) {
        double total = 0;
        for (int i = 0; i < cuantas; i++) {
            Vec los2 = new Vec(i, 1).mas(new Vec(1, i));
            total += los2.x * los2.y;
        }
        return total;
    }
    // endregion

    static final com.sun.management.ThreadMXBean MEDIDOR =
        (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    public static void main(String[] args) {
        long hilo = Thread.currentThread().threadId();
        double total = 0;
        // region: mide
        for (int vez = 1; vez <= 12; vez++) {
            long antes = MEDIDOR.getThreadAllocatedBytes(hilo);
            total += suma(10_000);
            long bytes = MEDIDOR.getThreadAllocatedBytes(hilo) - antes;
            System.out.println("vez " + vez + ": " + bytes + " bytes");
        }
        // endregion
        System.out.println(total);
    }
}
