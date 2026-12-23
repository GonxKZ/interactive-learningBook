import java.util.ArrayList;
import java.util.List;

public class Copia {
    // region: copia
    static <T> void copia(List<? extends T> de, List<? super T> a) {
        for (T cosa : de) a.add(cosa);
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        List<Integer> años = List.of(1944, 1945);
        List<Number> números = new ArrayList<>(List.of(0.5));
        List<Object> cosas = new ArrayList<>(List.of("ENIAC"));
        copia(años, números);
        copia(números, cosas);
        System.out.println(cosas);
        // endregion
    }
}
