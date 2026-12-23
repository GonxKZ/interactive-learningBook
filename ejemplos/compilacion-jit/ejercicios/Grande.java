import java.lang.management.ManagementFactory;

public class Grande {
    record Vec(double x, double y) {
        // region: mas
        Vec mas(Vec otro) {
            if (Double.isNaN(x)) throw new IllegalArgumentException("la x de este no es un número");
            if (Double.isInfinite(x)) throw new IllegalArgumentException("la x de este es infinita");
            if (x > 1e100) throw new IllegalArgumentException("la x de este es enorme: " + x);
            if (x < -1e100) throw new IllegalArgumentException("la x de este es muy negativa: " + x);
            if (Double.isNaN(y)) throw new IllegalArgumentException("la y de este no es un número");
            if (Double.isInfinite(y)) throw new IllegalArgumentException("la y de este es infinita");
            if (y > 1e100) throw new IllegalArgumentException("la y de este es enorme: " + y);
            if (y < -1e100) throw new IllegalArgumentException("la y de este es muy negativa: " + y);
            if (Double.isNaN(otro.x)) throw new IllegalArgumentException("la x del otro no es un número");
            if (Double.isInfinite(otro.x)) throw new IllegalArgumentException("la x del otro es infinita");
            if (otro.x > 1e100) throw new IllegalArgumentException("la x del otro es enorme: " + otro.x);
            if (otro.x < -1e100) throw new IllegalArgumentException("la x del otro es muy negativa: " + otro.x);
            if (Double.isNaN(otro.y)) throw new IllegalArgumentException("la y del otro no es un número");
            if (Double.isInfinite(otro.y)) throw new IllegalArgumentException("la y del otro es infinita");
            if (otro.y > 1e100) throw new IllegalArgumentException("la y del otro es enorme: " + otro.y);
            if (otro.y < -1e100) throw new IllegalArgumentException("la y del otro es muy negativa: " + otro.y);
            return new Vec(x + otro.x, y + otro.y);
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
