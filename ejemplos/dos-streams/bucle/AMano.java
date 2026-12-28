import java.util.*;
import java.util.function.Consumer;

public class AMano {
    public static void main(String[] args) {
        List<Integer> notas = List.of(3, 1, 2);
        // region: a-mano
        Consumer<Integer> escribe = n -> System.out.println(n);
        Consumer<Integer> multiplica = n -> escribe.accept(n * 10);
        Consumer<Integer> filtra = n -> { if (n > 2) multiplica.accept(n); };

        for (Integer n : notas) filtra.accept(n);
        // endregion
    }
}
