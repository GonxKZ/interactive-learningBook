import java.util.*;
import java.util.stream.*;

public class Etapas {
    public static void main(String[] args) {
        // region: etapas
        Stream<Integer> fuente = List.of(3, 1, 2).stream();
        Stream<Integer> filtrada = fuente.filter(n -> n > 1);
        Stream<Integer> multiplicada = filtrada.map(n -> n * 10);
        // endregion
        for (Stream<Integer> una : List.of(fuente, filtrada, multiplicada)) {
            System.out.println(una.getClass().getName());
        }
        // region: dos-ramas
        Stream<Integer> otra = filtrada.map(n -> n * 100);
        // endregion
    }
}
