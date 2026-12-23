import java.util.ArrayList;
import java.util.List;

class Formas {
    static void prueba() {
        // region: formas
        List<String> titulos = new ArrayList<>();

        List cruda = titulos;
        cruda.add(1944);

        List<?> dudosa = titulos;
        dudosa.add(1944);

        List<Object> ancha = titulos;
        ancha.add(1944);
        // endregion
    }
}
