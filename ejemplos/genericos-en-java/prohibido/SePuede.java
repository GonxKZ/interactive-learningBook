import java.util.Collection;
import java.util.List;

class SePuede {
    // region: pregunta
    static boolean esLista(Object o) {
        return o instanceof List<?>;
    }

    static boolean esLista(Collection<String> c) {
        return c instanceof List<String>;
    }
    // endregion
}
