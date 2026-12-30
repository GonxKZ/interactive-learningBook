import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;

/** `close` espera a que acaben todos los hilos que se han lanzado dentro. */
public class Bloque {
    static String pidePrecio() throws InterruptedException {
        Thread.sleep(100);
        throw new IllegalStateException("la tienda no contesta");
    }

    static String reserva() throws InterruptedException {
        Thread.sleep(300);
        System.out.println("  reserva hecha");
        return "mesa 4";
    }

    // region: compra
    static void compra() throws InterruptedException, ExecutionException {
        try (var hilos = Executors.newVirtualThreadPerTaskExecutor()) {
            var precio = hilos.submit(Bloque::pidePrecio);
            hilos.submit(Bloque::reserva);
            precio.get();
        }
    }
    // endregion

    public static void main(String[] args) throws InterruptedException {
        try {
            compra();
        } catch (ExecutionException fallo) {
            System.out.println("compra anulada: " + fallo.getCause().getMessage());
        }
    }
}
