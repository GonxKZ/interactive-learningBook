import java.util.List;
import java.util.stream.Stream;

public class Traza {
    // region: tuberia
    static Stream<Integer> cuadradosDePares(List<Integer> numeros) {
        return numeros.stream()
            .filter(n -> { System.out.println("  filtra " + n); return n % 2 == 0; })
            .map(n -> { System.out.println("  eleva " + n); return n * n; });
    }
    // endregion

    // region: uso
    public static void main(String[] args) {
        var numeros = List.of(1, 2, 3, 4, 5);
        var tuberia = cuadradosDePares(numeros);
        System.out.println("la tubería está hecha");
        System.out.println("el primero: " + tuberia.findFirst().get());

        System.out.println("todos: " + cuadradosDePares(numeros).toList());

        try {
            tuberia.findFirst();
        } catch (IllegalStateException error) {
            System.out.println("otra vez la misma: " + error.getMessage());
        }
    }
    // endregion
}
