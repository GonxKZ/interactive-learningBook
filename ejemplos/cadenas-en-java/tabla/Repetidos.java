import java.util.HashMap;
import java.util.Map;
import java.util.Random;
import java.util.function.UnaryOperator;

public class Repetidos {
    // region: unico
    static class Unicos {
        private final Map<String, String> vistos = new HashMap<>();

        /** El primer texto igual a este que se vio. */
        String unico(String s) {
            String antes = vistos.putIfAbsent(s, s);
            return antes == null ? s : antes;
        }
    }
    // endregion

    static long ocupado() {
        for (int i = 0; i < 3; i++) {
            System.gc();
        }
        Runtime r = Runtime.getRuntime();
        return r.totalMemory() - r.freeMemory();
    }

    /** Un millón de obras de mil autores, y los MB que quedan en el montón por sus nombres. */
    static void prueba(String nombre, UnaryOperator<String> guarda) {
        String[] autores = new String[1_000_000];
        Random azar = new Random(1);
        long antes = ocupado();
        for (int i = 0; i < autores.length; i++) {
            autores[i] = guarda.apply("autor " + azar.nextInt(1000));
        }
        long bytes = ocupado() - antes;
        System.out.println(nombre + Math.round(bytes / 1e6) + " MB, " + autores.length + " obras");
    }

    public static void main(String[] args) {
        prueba("calentar:   ", s -> s);
        prueba("sin hacer nada: ", s -> s);
        prueba("con intern():   ", String::intern);
        prueba("con un mapa:    ", new Unicos()::unico);
    }
}
