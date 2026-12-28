import java.util.*;
import java.util.stream.*;

public class Letras {
    // region: mala
    static Map<Integer, Integer> mala(List<String> palabras) {
        Map<Integer, Integer> cuantas = new HashMap<>();
        palabras.parallelStream().forEach(palabra ->
            cuantas.put(palabra.length(), cuantas.getOrDefault(palabra.length(), 0) + 1));
        return cuantas;
    }
    // endregion

    // region: buena
    static Map<Integer, Integer> buena(List<String> palabras) {
        return palabras.parallelStream().collect(
            () -> new HashMap<>(),
            (cuantas, palabra) -> cuantas.merge(palabra.length(), 1, (a, b) -> a + b),
            (unas, otras) -> otras.forEach((largo, n) -> unas.merge(largo, n, (a, b) -> a + b)));
    }
    // endregion

    public static void main(String[] args) {
        List<String> palabras = IntStream.range(0, 90_000)
            .mapToObj(i -> List.of("do", "sol", "nota").get(i % 3)).toList();
        System.out.println(mala(palabras));
        System.out.println(buena(palabras));
    }
}
