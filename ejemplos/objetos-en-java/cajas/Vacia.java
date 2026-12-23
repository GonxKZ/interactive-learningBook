import java.util.HashMap;
import java.util.Map;

public class Vacia {
    public static void main(String[] args) {
        // region: uso
        Map<String, Integer> puntos = new HashMap<>();
        puntos.put("Ada", 10);
        int deGrace = puntos.get("Grace");
        System.out.println(deGrace);
        // endregion
    }
}
