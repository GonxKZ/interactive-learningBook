import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Final {
    record Partida(String jugador, List<Integer> puntos) {}

    public static void main(String[] args) {
        // region: final
        final var puntos = new ArrayList<>(List.of(1, 2, 3));
        puntos.add(4);
        System.out.println("la lista final: " + puntos);
        // endregion

        // region: vista
        List<Integer> vista = Collections.unmodifiableList(puntos);
        List<Integer> copia = List.copyOf(puntos);
        try {
            vista.add(5);
        } catch (UnsupportedOperationException error) {
            System.out.println("por la vista no se puede añadir");
        }
        puntos.add(5);
        System.out.println("la vista: " + vista);
        System.out.println("la copia: " + copia);
        // endregion

        // region: record
        var partida = new Partida("Ada", puntos);
        puntos.clear();
        System.out.println(partida);
        // endregion
    }
}
