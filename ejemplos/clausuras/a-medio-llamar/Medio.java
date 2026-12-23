import java.lang.management.ManagementFactory;
import java.util.function.DoubleUnaryOperator;
import java.util.function.DoubleFunction;

public class Medio {
    // region: funciones
    static final DoubleFunction<DoubleFunction<DoubleUnaryOperator>> MUEVE =
        v -> dt -> x -> x + v * dt;
    // endregion

    static DoubleUnaryOperator[] guardadas = new DoubleUnaryOperator[1000];

    public static void main(String[] args) {
        System.out.println(MUEVE.apply(3).apply(0.5).applyAsDouble(10));
        var hilo = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        long yo = Thread.currentThread().threadId();
        hilo.getThreadAllocatedBytes(yo);
        long antes = hilo.getThreadAllocatedBytes(yo);
        for (int i = 0; i < 1000; i++) guardadas[i] = MUEVE.apply(i).apply(0.5);
        long bytes = hilo.getThreadAllocatedBytes(yo) - antes;
        System.out.println("dar v y dt pide " + bytes / 1000 + " bytes cada vez");
    }
}
