import java.lang.ref.WeakReference;
import jdk.internal.vm.Continuation;
import jdk.internal.vm.ContinuationScope;

public class Soltada {
    static final ContinuationScope AQUI = new ContinuationScope("aquí");
    static int ejecutados;

    static void cuenta() {
        try {
            for (int i = 0; i < 3; i++) Continuation.yield(AQUI);
        } finally {
            ejecutados++;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        var entera = new Continuation(AQUI, Soltada::cuenta);
        while (!entera.isDone()) entera.run();
        System.out.println("después de acabar una, finally ejecutados: " + ejecutados);

        var parada = new Continuation(AQUI, Soltada::cuenta);
        parada.run();
        var suelta = new WeakReference<>(parada);
        parada = null;
        while (suelta.get() != null) {        // hasta que el recolector se la lleve
            System.gc();
            Thread.sleep(20);
        }
        System.out.println("después de soltar otra a medias, los mismos: " + ejecutados);
    }
}
