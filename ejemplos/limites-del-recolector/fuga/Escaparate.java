import java.util.HashMap;
import java.util.Map;

class Escaparate {
    // region: servidor
    static final Map<String, byte[]> hechas = new HashMap<>();

    static byte[] pagina(String direccion) {
        return hechas.computeIfAbsent(direccion, Escaparate::compone);
    }
    // endregion

    static byte[] compone(String direccion) {
        return new byte[10_000];
    }

    // region: visitas
    public static void main(String[] args) {
        int servidas = 0;
        try {
            for (; servidas < 100_000; servidas++) pagina("/zapatos?visita=" + servidas);
            System.out.println("servidas " + servidas + " páginas");
        } catch (OutOfMemoryError e) {
            hechas.clear(); // hace falta sitio hasta para contarlo
            System.out.println("se acaba la memoria en la visita " + servidas + ": " + e.getMessage());
        }
    }
    // endregion
}
