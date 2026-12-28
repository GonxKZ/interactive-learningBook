import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.*;

public class Listas {
    public static void main(String[] args) {
        // region: listas
        AtomicInteger listas = new AtomicInteger();
        List<Integer> todos = IntStream.range(0, 1_000_000).parallel().boxed().collect(
            () -> {
                listas.incrementAndGet();
                return new ArrayList<Integer>();
            },
            (lista, n) -> lista.add(n),
            (una, otra) -> una.addAll(otra));
        System.out.println(todos.size() + " números en " + listas + " listas");
        // endregion
    }
}
