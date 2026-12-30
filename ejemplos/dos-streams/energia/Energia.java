import java.lang.management.ManagementFactory;
import java.math.BigDecimal;
import java.util.*;
import java.util.function.DoubleSupplier;

public class Energia {
    // region: particula
    record Particula(double x, double y, double vx, double vy) {
        double energia() {
            return (vx * vx + vy * vy) / 2 + y;
        }
    }
    // endregion

    // region: maneras
    static double conBucle(List<Particula> todas) {
        double total = 0;
        for (Particula p : todas) total += p.energia();
        return total;
    }

    static double conTuberia(List<Particula> todas) {
        return todas.stream().mapToDouble(p -> p.energia()).sum();
    }

    static double repartida(List<Particula> todas) {
        return todas.parallelStream().mapToDouble(p -> p.energia()).sum();
    }
    // endregion

    static List<Particula> crea(int cuantas) {
        double lado = Math.sqrt(cuantas / 4.0);
        Random azar = new Random(2026);
        List<Particula> todas = new ArrayList<>();
        for (int i = 0; i < cuantas; i++) {
            todas.add(new Particula(azar.nextDouble() * lado, azar.nextDouble() * lado,
                azar.nextGaussian(), azar.nextGaussian()));
        }
        return todas;
    }

    static final com.sun.management.ThreadMXBean MEDIDOR =
        (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    static void mide(String nombre, DoubleSupplier cuenta) {
        for (int i = 0; i < 20; i++) cuenta.getAsDouble();  // al principio se cargan clases, y eso también pide memoria
        long antes = MEDIDOR.getTotalThreadAllocatedBytes();
        double total = cuenta.getAsDouble();
        long bytes = MEDIDOR.getTotalThreadAllocatedBytes() - antes;
        System.out.println(nombre + total + "  " + bytes + " bytes");
    }

    public static void main(String[] args) {
        for (int cuantas : new int[] {1024, 1 << 20}) {
            List<Particula> todas = crea(cuantas);
            System.out.println(cuantas + " partículas");
            mide("bucle      ", () -> conBucle(todas));
            mide("tubería    ", () -> conTuberia(todas));
            mide("repartida  ", () -> repartida(todas));
            BigDecimal exacta = BigDecimal.ZERO;
            for (Particula p : todas) exacta = exacta.add(new BigDecimal(p.energia()));
            System.out.println("sin redondear  " + exacta.doubleValue());
        }
    }
}
