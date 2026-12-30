import java.lang.management.ManagementFactory;
import java.util.function.IntSupplier;

public class Caliente {
    static IntSupplier recuerda(int n) { return () -> n + 1; }

    // region: suma
    static long suma(int veces) {
        long total = 0;
        for (int i = 0; i < veces; i++) total += recuerda(i).getAsInt();
        return total;
    }
    // endregion

    static long bytes(int veces) {
        var hilo = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        long yo = Thread.currentThread().threadId();
        long antes = hilo.getThreadAllocatedBytes(yo);
        suma(veces);
        return hilo.getThreadAllocatedBytes(yo) - antes;
    }

    public static void main(String[] args) {
        suma(1);
        bytes(1);
        System.out.println("recién arrancado: " + bytes(1000) / 1000 + " bytes por clausura");
        for (int i = 0; i < 20_000; i++) suma(1000);
        System.out.println("después de un rato: " + bytes(1000) / 1000 + " bytes por clausura");
    }
}
