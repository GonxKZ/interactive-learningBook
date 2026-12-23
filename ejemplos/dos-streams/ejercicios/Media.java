import java.util.stream.*;

public class Media {
    public static void main(String[] args) {
        // region: mala
        System.out.println(DoubleStream.of(1, 2, 3, 4).reduce((a, b) -> (a + b) / 2).getAsDouble());
        System.out.println(DoubleStream.of(1, 2, 3, 4).parallel().reduce((a, b) -> (a + b) / 2).getAsDouble());
        // endregion
        System.out.println(DoubleStream.of(1, 2, 3).reduce((a, b) -> (a + b) / 2).getAsDouble());
        System.out.println(DoubleStream.of(1, 2, 3).parallel().reduce((a, b) -> (a + b) / 2).getAsDouble());
        // region: buena
        double[] sumaYCuenta = DoubleStream.of(1, 2, 3).parallel().collect(
            () -> new double[2],
            (par, n) -> { par[0] += n; par[1]++; },
            (uno, otro) -> { uno[0] += otro[0]; uno[1] += otro[1]; });
        System.out.println(sumaYCuenta[0] / sumaYCuenta[1]);
        // endregion
    }
}
