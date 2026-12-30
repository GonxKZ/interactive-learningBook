import java.util.HashMap;
import java.util.Map;

class Tienda {
    static final Map<String, byte[]> hechas = new HashMap<>();

    static byte[] pagina(String direccion) {
        return hechas.computeIfAbsent(direccion, Tienda::compone);
    }

    static byte[] compone(String direccion) {
        return new byte[10_000];
    }

    public static void main(String[] args) {
        for (int i = 0; i < 3000; i++) pagina("/zapatos?visita=" + i);
        System.gc(); // las que queden después las tiene alguien
        System.out.println("servidas 3000 páginas");
    }
}
