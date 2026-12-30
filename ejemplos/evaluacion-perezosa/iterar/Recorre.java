import java.lang.management.ManagementFactory;
import java.util.ArrayList;
import java.util.List;

public class Recorre {
    // region: suma
    static long suma(List<Integer> lista) {
        long total = 0;
        for (int v : lista) total += v;
        return total;
    }
    // endregion

    static long bytes(List<Integer> lista) {
        var hilo = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        long yo = Thread.currentThread().threadId();
        long antes = hilo.getThreadAllocatedBytes(yo);
        suma(lista);
        return hilo.getThreadAllocatedBytes(yo) - antes;
    }

    public static void main(String[] args) {
        bytes(new ArrayList<>(List.of(1)));
        for (int n : new int[] {10, 1_000_000}) {
            var lista = new ArrayList<Integer>();
            for (int i = 0; i < n; i++) lista.add(i % 100);
            System.out.println("recorrer " + n + " elementos pide " + bytes(lista) + " bytes");
        }
    }
}
