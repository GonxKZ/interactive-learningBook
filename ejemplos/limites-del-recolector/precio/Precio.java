import com.sun.management.ThreadMXBean;
import java.lang.management.ManagementFactory;
import java.lang.ref.Cleaner;
import java.util.function.IntFunction;

class Precio {
    static final Cleaner LIMPIADOR = Cleaner.create();
    /** Los mil últimos. Los demás ya no los tiene nadie. */
    static final Object[] ultimos = new Object[1000];
    static int cerrados = 0;

    // region: clases
    static class Corriente {
        final int numero;

        Corriente(int numero) {
            this.numero = numero;
        }
    }

    static class ConFinalizador extends Corriente {
        ConFinalizador(int numero) {
            super(numero);
        }

        @Override
        protected void finalize() {
            cerrados++;
        }
    }

    static class ConCleaner extends Corriente {
        ConCleaner(int numero) {
            super(numero);
            LIMPIADOR.register(this, () -> cerrados++);
        }
    }
    // endregion

    static void crea(IntFunction<Object> uno, int cuantos) {
        for (int i = 0; i < cuantos; i++) ultimos[i % 1000] = uno.apply(i);
    }

    public static void main(String[] args) {
        IntFunction<Object> uno = switch (args[0]) {
            case "corriente" -> Corriente::new;
            case "finalizador" -> ConFinalizador::new;
            default -> ConCleaner::new;
        };
        var hilo = (ThreadMXBean) ManagementFactory.getThreadMXBean();
        int cuantos = 2_000_000;
        crea(uno, cuantos / 10);
        long bytes = hilo.getCurrentThreadAllocatedBytes(), empieza = System.nanoTime();
        crea(uno, cuantos);
        double nanos = (System.nanoTime() - empieza) / (double) cuantos;
        bytes = (hilo.getCurrentThreadAllocatedBytes() - bytes) / cuantos;
        System.out.printf("%-12s %4d bytes y %5.0f ns cada uno%n", args[0], bytes, nanos);
    }
}
