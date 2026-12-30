import java.util.ArrayList;
import java.util.List;

public class Quita {
    public static void main(String[] args) {
        // region: uso
        List<Integer> dorsales = new ArrayList<>(List.of(1, 2, 3));
        dorsales.remove(1);
        System.out.println(dorsales);
        // endregion
        // region: caja
        dorsales.remove(Integer.valueOf(1));
        System.out.println(dorsales);
        // endregion
    }
}
