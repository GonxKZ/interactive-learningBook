import java.util.stream.*;

public class Cuatro {
    public static void main(String[] args) {
        // region: cuatro
        System.out.println(DoubleStream.of(1, 1e16, -1e16, 1).reduce(0, (a, b) -> a + b));
        System.out.println(DoubleStream.of(1, 1e16, -1e16, 1).parallel().reduce(0, (a, b) -> a + b));
        System.out.println(DoubleStream.of(1, 1e16, -1e16, 1).sum());
        // endregion
    }
}
