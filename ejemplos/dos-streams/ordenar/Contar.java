import java.util.*;

public class Contar {
    public static void main(String[] args) {
        // region: contar
        long todas = List.of(3, 1, 2).stream()
            .peek(n -> System.out.println("pasa " + n))
            .count();
        System.out.println(todas);
        // endregion
        System.out.println("--");
        // region: filtrar
        long algunas = List.of(3, 1, 2).stream()
            .filter(n -> n > 0)
            .peek(n -> System.out.println("pasa " + n))
            .count();
        System.out.println(algunas);
        // endregion
    }
}
