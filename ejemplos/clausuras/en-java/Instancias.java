import java.lang.management.ManagementFactory;
import java.util.function.IntSupplier;

public class Instancias {
    static final com.sun.management.ThreadMXBean HILO =
        (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    static IntSupplier siete() { return () -> 7; }
    static IntSupplier recuerda(int n) { return () -> n + 1; }
    static IntSupplier recuerda(int n, long m) { return () -> n + (int) m; }

    static IntSupplier[] guardadas = new IntSupplier[1000];

    static long bytes(java.util.function.IntFunction<IntSupplier> crea) {
        long hilo = Thread.currentThread().threadId();
        crea.apply(0);
        long antes = HILO.getThreadAllocatedBytes(hilo);
        for (int i = 0; i < 1000; i++) guardadas[i] = crea.apply(i);
        return (HILO.getThreadAllocatedBytes(hilo) - antes) / 1000;
    }

    public static void main(String[] args) {
        System.out.println("siete() da siempre el mismo objeto: " + (siete() == siete()));
        System.out.println("recuerda(1) da siempre el mismo objeto: " + (recuerda(1) == recuerda(1)));
        bytes(i -> siete()); bytes(i -> recuerda(i)); bytes(i -> recuerda(i, i));
        System.out.println("sin capturar nada: " + bytes(i -> siete()) + " bytes por evaluación");
        System.out.println("con un int:        " + bytes(i -> recuerda(i)) + " bytes por evaluación");
        System.out.println("con un int y un long: " + bytes(i -> recuerda(i, i)) + " bytes por evaluación");
    }
}
