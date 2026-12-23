import com.sun.management.ThreadMXBean;
import java.lang.management.ManagementFactory;
import java.util.function.Supplier;

class Medida {
    static final ThreadMXBean HILO = (ThreadMXBean) ManagementFactory.getThreadMXBean();
    static Object queda;

    // region: bytes
    /** Los bytes que pide este hilo mientras fabrica algo. */
    static long bytes(Supplier<Object> fabrica) {
        for (int i = 0; i < 5; i++) {
            queda = fabrica.get();      // las primeras veces la JVM también crea cosas suyas
        }
        long antes = HILO.getCurrentThreadAllocatedBytes();
        queda = fabrica.get();
        return HILO.getCurrentThreadAllocatedBytes() - antes;
    }
    // endregion
}
