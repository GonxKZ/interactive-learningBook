import java.lang.management.ManagementFactory;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import jdk.internal.vm.Continuation;
import jdk.internal.vm.ContinuationScope;

public class Tabla {
    static final ContinuationScope AQUI = new ContinuationScope("aquí");
    static final com.sun.management.ThreadMXBean BEAN = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    static void cuenta() {
        for (int i = 0; i < 3; i++) Continuation.yield(AQUI);
    }

    static void tabla() {
        for (int fila = 0; fila < 2; fila++) cuenta();
    }

    static long pedidos() {
        return BEAN.getThreadAllocatedBytes(Thread.currentThread().threadId());
    }

    // La primera variable de cada método que tiene a medias una continuación parada. La clase que las enseña es
    // de uso interno, y solo se llega a ella por reflexión.
    static Map<String, Object> variables(Continuation c) throws Exception {
        var clase = Class.forName("java.lang.LiveStackFrame");
        var abre = clase.getDeclaredMethod("getStackWalker", Set.class, ContinuationScope.class, Continuation.class);
        var locales = clase.getDeclaredMethod("getLocals");
        abre.setAccessible(true);
        locales.setAccessible(true);
        var suyas = new HashMap<String, Object>();
        ((StackWalker) abre.invoke(null, Set.of(), AQUI, c)).forEach(marco -> {
            try {
                var todas = (Object[]) locales.invoke(marco);
                if (todas.length > 0) suyas.putIfAbsent(marco.getMethodName(), todas[0]);
            } catch (ReflectiveOperationException error) {
                throw new IllegalStateException(error);
            }
        });
        return suyas;
    }

    static long loQuePide(Continuation c) {
        long antes = pedidos();
        c.run();
        return pedidos() - antes;
    }

    public static void main(String[] args) throws Exception {
        int ensayos = Integer.parseInt(args[0]);
        long primera = 0;
        for (int k = 0; k < ensayos; k++) {
            var ensayo = new Continuation(AQUI, Tabla::tabla);
            primera = loQuePide(ensayo);
            while (!ensayo.isDone()) ensayo.run();
        }
        if (ensayos > 1000) {
            System.out.println("compilada, la primera parada pide " + primera + " bytes");
            return;
        }
        var c = new Continuation(AQUI, Tabla::tabla);
        for (long pide = loQuePide(c); !c.isDone(); pide = loQuePide(c)) {
            var suyas = variables(c);
            System.out.println("fila " + suyas.get("tabla") + ", i " + suyas.get("cuenta") + ": ha pedido " + pide + " bytes");
        }
    }
}
