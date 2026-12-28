import java.util.stream.*;

public class Resta {
    public static void main(String[] args) {
        // region: resta
        IntStream uno = IntStream.rangeClosed(1, 8);
        System.out.println(uno.reduce(0, (a, b) -> a - b));
        IntStream otro = IntStream.rangeClosed(1, 8).parallel();
        System.out.println(otro.reduce(0, (a, b) -> a - b));
        // endregion
    }
}
