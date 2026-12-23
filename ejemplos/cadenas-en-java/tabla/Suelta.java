import java.lang.ref.WeakReference;
import java.util.HashMap;
import java.util.Map;

public class Suelta {
    static final Map<String, String> vistos = new HashMap<>();

    static String unico(String s) {
        String antes = vistos.putIfAbsent(s, s);
        return antes == null ? s : antes;
    }

    public static void main(String[] args) {
        // region: uso
        var conIntern = new WeakReference<>("obra ".concat("1").intern());
        var conMapa = new WeakReference<>(unico("obra ".concat("2")));
        System.gc();
        System.out.println("con intern(): " + conIntern.get());
        System.out.println("con el mapa:  " + conMapa.get());
        vistos.clear();
        System.gc();
        System.out.println("mapa vacío:   " + conMapa.get());
        // endregion
    }
}
