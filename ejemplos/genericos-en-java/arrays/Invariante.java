import java.util.ArrayList;
import java.util.List;

class Invariante {
    public static void main(String[] args) {
        // region: uso
        List<String> titulos = new ArrayList<>();
        List<Object> cosas = titulos;
        cosas.add(1944);
        // endregion
    }
}
