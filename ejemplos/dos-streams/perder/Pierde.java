import java.util.*;
import java.util.stream.*;

public class Pierde {
    public static void main(String[] args) {
        for (int vez = 0; vez < 8; vez++) {
            try {
                // region: pierde
                List<Integer> todos = new ArrayList<>();
                IntStream.range(0, 100_000).parallel().forEach(n -> todos.add(n));
                System.out.println(todos.size() + " números, " + Collections.frequency(todos, null) + " null");
                // endregion
            } catch (RuntimeException error) {
                System.out.println(error.getClass().getSimpleName());
            }
        }
    }
}
