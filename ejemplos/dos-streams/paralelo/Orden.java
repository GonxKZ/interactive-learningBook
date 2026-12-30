import java.util.stream.*;

public class Orden {
    public static void main(String[] args) {
        // region: orden
        IntStream.range(0, 10).parallel().forEach(n -> System.out.print(n + " "));
        System.out.println();
        IntStream.range(0, 10).parallel().forEachOrdered(n -> System.out.print(n + " "));
        System.out.println();
        System.out.println(IntStream.range(0, 10).parallel().map(n -> n * n).boxed().toList());
        // endregion
    }
}
