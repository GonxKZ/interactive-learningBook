import java.util.ArrayList;
import java.util.List;

public class Lista {
    // region: anuario
    @SuppressWarnings({"rawtypes", "unchecked"})
    static void apunta(List lista) {        // de cuando las listas no decían qué guardan
        lista.add(1944);
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        List<String> titulos = new ArrayList<>();
        apunta(titulos);
        System.out.println("hay " + titulos.size());
        String primero = titulos.get(0);
        // endregion
        System.out.println(primero);
    }
}
