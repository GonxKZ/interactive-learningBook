import java.util.*;
import java.util.function.IntUnaryOperator;

public class Llamadas {
    // region: cinco
    private final List<Integer> lista = new ArrayList<>();
    private int veces;

    void prueba(StringBuilder texto) {
        int m = Math.max(3, 4);              // una función de una clase
        texto.append(m);                     // un método de un objeto
        lista.add(m);                        // un método de una interfaz
        IntUnaryOperator doble = x -> 2 * x; // una lambda
        String s = super.toString();         // el del padre, y ningún otro
    }
    // endregion

    public static void main(String[] args) {
        new Llamadas().prueba(new StringBuilder());
    }
}
