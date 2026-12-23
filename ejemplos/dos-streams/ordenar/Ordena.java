import java.util.*;

public class Ordena {
    public static void main(String[] args) {
        // region: ordena
        Optional<Integer> menor = List.of(3, 1, 2).stream()
            .peek(n -> System.out.print("entra " + n + ", "))
            .sorted()
            .peek(n -> System.out.print("sale " + n + ", "))
            .findFirst();
        // endregion
        System.out.println(menor);
    }
}
