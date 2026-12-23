import java.lang.management.ManagementFactory;
import jdk.internal.vm.Continuation;
import jdk.internal.vm.ContinuationScope;

public class Bytes {
    static final ContinuationScope AQUI = new ContinuationScope("aquí");
    static final com.sun.management.ThreadMXBean BEAN = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    static int baja(int niveles) {
        if (niveles == 0) { Continuation.yield(AQUI); return 0; }
        return 1 + baja(niveles - 1);
    }

    static long bytes(int niveles) {
        var c = new Continuation(AQUI, () -> baja(niveles));
        long yo = Thread.currentThread().threadId();
        long antes = BEAN.getThreadAllocatedBytes(yo);
        c.run();
        long r = BEAN.getThreadAllocatedBytes(yo) - antes;
        c.run();
        return r;
    }

    public static void main(String[] args) {
        int vueltas = Integer.parseInt(args[0]);
        for (int i = 0; i < vueltas; i++) bytes(i % 20);
        for (int n : new int[] {0, 10, 100}) System.out.println("parada a " + n + " llamadas de profundidad: " + bytes(n) + " bytes");
    }
}
