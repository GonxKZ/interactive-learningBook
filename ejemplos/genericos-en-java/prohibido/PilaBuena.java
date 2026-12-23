import java.util.function.IntFunction;
import java.util.function.Supplier;

public class PilaBuena {
    // region: pila
    static class Pila<T> {
        final T[] casillas;
        final Supplier<T> hazUna;

        Pila(IntFunction<T[]> hazVarias, Supplier<T> hazUna) {
            this.casillas = hazVarias.apply(16);
            this.hazUna = hazUna;
        }

        T nueva() { return hazUna.get(); }
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        Pila<StringBuilder> pila =
            new Pila<>(StringBuilder[]::new, StringBuilder::new);
        System.out.println(pila.casillas.getClass().getSimpleName());
        System.out.println(pila.nueva().append("ENIAC"));
        // endregion
    }
}
