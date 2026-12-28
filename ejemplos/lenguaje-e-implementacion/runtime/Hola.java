import java.io.IOException;
import java.nio.file.*;
import java.util.TreeMap;
import java.util.stream.*;

public class Hola {
    public static void main(String[] args) throws IOException {
        try (Stream<Path> hilos = Files.list(Path.of("/proc/self/task"))) {
            var nombres = hilos.map(Hola::nombre).collect(Collectors.groupingBy(n -> n, TreeMap::new, Collectors.counting()));
            System.out.println("hola, soy " + nombres.values().stream().mapToLong(n -> n).sum());
            nombres.forEach((nombre, veces) -> System.out.println("  " + nombre + (veces > 1 ? ", " + veces : "")));
        }
    }

    static String nombre(Path hilo) {
        try {
            return Files.readString(hilo.resolve("comm")).strip().replaceAll("#\\d+$", "");
        } catch (IOException e) {
            return "?";
        }
    }
}
