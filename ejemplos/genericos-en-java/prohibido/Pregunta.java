import java.util.List;

class Pregunta {
    // region: pregunta
    static boolean sonTextos(Object o) {
        return o instanceof List<String>;
    }
    // endregion
}
