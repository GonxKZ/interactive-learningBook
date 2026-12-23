import java.lang.management.ManagementFactory;
import java.util.Arrays;

public class Pasos {
    // region: nueva
    static int[] movidas(int[] x, int[] v) {
        int[] nueva = new int[x.length];
        for (int i = 0; i < x.length; i++) nueva[i] = x[i] + v[i];
        return nueva;
    }
    // endregion

    // region: misma
    static void mueve(int[] x, int[] v) {
        for (int i = 0; i < x.length; i++) x[i] += v[i];
    }
    // endregion

    static long pedidos(Runnable cien) {
        var hilo = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        long yo = Thread.currentThread().threadId();
        long antes = hilo.getThreadAllocatedBytes(yo);
        cien.run();
        return hilo.getThreadAllocatedBytes(yo) - antes;
    }

    public static void main(String[] args) {
        int[] v = new int[1_000_000];
        Arrays.fill(v, 3);
        int[][] caja = {new int[v.length], new int[v.length]};

        Runnable misma = () -> { for (int paso = 0; paso < 100; paso++) mueve(caja[0], v); };
        Runnable nueva = () -> { for (int paso = 0; paso < 100; paso++) caja[1] = movidas(caja[1], v); };
        pedidos(misma);
        pedidos(nueva);

        System.out.println("la misma caja:     " + pedidos(misma) + " bytes");
        System.out.println("una caja por paso: " + pedidos(nueva) + " bytes");
        System.out.println("acaban igual: " + Arrays.equals(caja[0], caja[1]));
    }
}
