import java.util.List;

public class Varias {
    // region: varias
    static void mezcla(List<String>... listas) {
        Object[] cosas = listas;
        cosas[0] = List.of(1944);
        String primero = listas[0].get(0);
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        mezcla(List.of("ENIAC"), List.of("EDSAC"));
        // endregion
    }
}
