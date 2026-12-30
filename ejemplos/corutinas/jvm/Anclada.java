import jdk.internal.vm.Continuation;
import jdk.internal.vm.ContinuationScope;

public class Anclada {
    static final ContinuationScope AQUI = new ContinuationScope("aquí");

    // region: caminos
    static void baja(int niveles) {
        if (niveles == 0) Continuation.yield(AQUI);
        else baja(niveles - 1);
    }

    static synchronized void conCerrojo() {
        baja(3);
    }

    static class Ajustes {
        static final int LEIDOS;
        static {                       // se ejecuta la primera vez que alguien usa la clase
            baja(3);
            LEIDOS = 1;
        }
    }
    // endregion

    static void prueba(String nombre, Runnable cuerpo) {
        try {
            new Continuation(AQUI, cuerpo).run();
            System.out.println(nombre + ": se ha parado");
        } catch (Throwable error) {
            while (error.getCause() != null) error = error.getCause();
            System.out.println(nombre + ": " + error.getMessage());
        }
    }

    public static void main(String[] args) {
        // region: pruebas
        prueba("con tres llamadas", () -> baja(3));
        prueba("dentro de synchronized", () -> conCerrojo());
        prueba("al cargar una clase", () -> System.out.println(Ajustes.LEIDOS));
        // endregion
    }
}
