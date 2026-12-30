import jdk.internal.vm.Continuation;
import jdk.internal.vm.ContinuationScope;

public class Clavada {
    static final ContinuationScope AQUI = new ContinuationScope("aquí");

    static void cuenta() {
        for (int i = 0; i < 3; i++) Continuation.yield(AQUI);
    }

    static class Columnas {
        static final int CUANTAS;
        static {                          // lo ejecuta la máquina la primera vez que alguien usa la clase
            cuenta();
            CUANTAS = 3;
        }
    }

    static void tabla() {
        for (int fila = 0; fila < 2; fila++) System.out.println(Columnas.CUANTAS);
    }

    public static void main(String[] args) {
        try {
            new Continuation(AQUI, Clavada::tabla).run();
            System.out.println("se ha parado");
        } catch (Throwable error) {
            while (error.getCause() != null) error = error.getCause();
            System.out.println("no se ha parado: " + error.getMessage());
            for (var marco : error.getStackTrace()) System.out.println("  " + marco.getMethodName());
        }
    }
}
