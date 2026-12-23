import java.util.ArrayList;
import java.util.List;

public class Misma {
    public static void main(String[] args) {
        // region: uso
        List<String> titulos = new ArrayList<>();
        List<Integer> años = new ArrayList<>();
        System.out.println(titulos.getClass() == años.getClass());
        System.out.println(titulos.getClass());
        // endregion
    }
}
