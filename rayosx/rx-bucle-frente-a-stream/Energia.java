import java.util.stream.IntStream;

class Energia {
    // region: bucle
    static int bucle(int[] velocidades) {
        int suma = 0;
        for (int v : velocidades)
            if (v > 0) suma += v * v;
        return suma;
    }
    // endregion

    // region: tuberia
    static int tuberia(int[] velocidades) {
        return IntStream.of(velocidades)
            .filter(v -> v > 0)
            .map(v -> v * v)
            .sum();
    }
    // endregion
}
