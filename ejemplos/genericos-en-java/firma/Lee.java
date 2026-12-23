import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;

public class Lee {
    // region: clases
    static class Titulos extends ArrayList<String> {}

    static List<Integer> años = new ArrayList<>();
    // endregion

    public static void main(String[] args) throws Exception {
        // region: uso
        System.out.println(Titulos.class.getGenericSuperclass());
        Field campo = Lee.class.getDeclaredField("años");
        System.out.println(campo.getGenericType());
        System.out.println(años.getClass().getGenericSuperclass());
        // endregion
    }
}
