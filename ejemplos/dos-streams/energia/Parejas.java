import java.util.*;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.stream.*;

public class Parejas {
    record Particula(double x, double y) {}

    // region: empujes
    static double empujes(List<Particula> todas, int i) {
        Particula una = todas.get(i);
        double total = 0;
        for (int j = i + 1; j < todas.size(); j++) {
            Particula otra = todas.get(j);
            double dx = una.x - otra.x, dy = una.y - otra.y;
            double cerca = 1 - (dx * dx + dy * dy);
            if (cerca > 0) total += 64 * cerca * cerca * cerca / 6;
        }
        return total;
    }

    static double deTodas(List<Particula> todas) {
        return IntStream.range(0, todas.size()).parallel().mapToDouble(i -> empujes(todas, i)).sum();
    }
    // endregion

    public static void main(String[] args) {
        int cuantas = 1024;
        Random azar = new Random(2026);
        List<Particula> todas = new ArrayList<>();
        for (int i = 0; i < cuantas; i++) todas.add(new Particula(azar.nextDouble() * 16, azar.nextDouble() * 16));
        System.out.println("energía de los empujes: " + deTodas(todas));

        Queue<int[]> trozos = new ConcurrentLinkedQueue<>();
        IntStream.range(0, cuantas).parallel().boxed().collect(
            () -> {
                int[] cuenta = new int[2];
                trozos.add(cuenta);
                return cuenta;
            },
            (cuenta, i) -> {
                cuenta[0]++;
                cuenta[1] += cuantas - 1 - i;
            },
            (una, otra) -> {});
        System.out.println(trozos.size() + " trozos de " + trozos.peek()[0] + " partículas");
        System.out.println("parejas de cada uno: "
            + trozos.stream().map(cuenta -> cuenta[1]).sorted(Comparator.reverseOrder()).toList());
    }
}
