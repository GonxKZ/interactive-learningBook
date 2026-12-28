import java.util.*;
import java.util.stream.*;

public class Junta {
    public static void main(String[] args) {
        // region: junta
        List<Integer> todos = IntStream.range(0, 8).parallel().boxed().collect(
            () -> new ArrayList<Integer>(),
            (lista, n) -> lista.add(n),
            (una, otra) -> {
                System.out.println(una + " y " + otra);
                una.addAll(otra);
            });
        // endregion
        System.out.println(todos);
    }
}
