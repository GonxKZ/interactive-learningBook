import java.util.ArrayList;
import java.util.List;

public class Firme {
    // region: copia
    static <T> void copia(List<T> de, List<T> a) {
        for (T cosa : de) a.add(cosa);
    }
    // endregion

    static void usa() {
        // region: uso
        List<Integer> años = List.of(1944, 1945);
        List<Number> números = new ArrayList<>(List.of(0.5));
        copia(años, números);
        // endregion
    }
}
