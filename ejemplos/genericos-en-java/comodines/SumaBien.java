import java.util.List;

public class SumaBien {
    // region: suma
    static double suma(List<? extends Number> v) {
        double total = 0;
        for (Number n : v) total += n.doubleValue();
        return total;
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        System.out.println(suma(List.of(1944, 1945, 1949)));
        System.out.println(suma(List.of(0.5, 0.25)));
        // endregion
    }
}
