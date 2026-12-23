import java.util.stream.*;

public class Principio {
    public static void main(String[] args) {
        // region: principio
        System.out.println(IntStream.rangeClosed(1, 8).reduce(100, (a, b) -> a + b));
        System.out.println(IntStream.rangeClosed(1, 8).parallel().reduce(100, (a, b) -> a + b));
        // endregion
    }
}
