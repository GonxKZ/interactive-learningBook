import java.util.List;

public class Suma {
    // region: suma
    static double suma(List<Number> v) {
        double total = 0;
        for (Number n : v) total += n.doubleValue();
        return total;
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        List<Integer> años = List.of(1944, 1945, 1949);
        System.out.println(suma(años));
        // endregion
    }
}
