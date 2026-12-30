import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class Sabe {
    // region: sabe
    static void sabe(String nombre, Spliterator<?> fuente) {
        System.out.println(nombre
            + "  tamaño " + (fuente.hasCharacteristics(Spliterator.SIZED) ? "sí" : "no")
            + "  orden " + (fuente.hasCharacteristics(Spliterator.ORDERED) ? "sí" : "no"));
    }
    // endregion

    public static void main(String[] args) throws IOException {
        List<Integer> notas = List.of(3, 1, 2);
        Files.writeString(Path.of("notas.txt"), "do\nre\n");
        // region: fuentes
        sabe("lista          ", notas.stream().spliterator());
        sabe("lista y map    ", notas.stream().map(n -> n * 10).spliterator());
        sabe("lista y filter ", notas.stream().filter(n -> n > 1).spliterator());
        sabe("conjunto       ", new HashSet<>(notas).stream().spliterator());
        sabe("iterate        ", Stream.iterate(1, n -> n + 1).spliterator());
        sabe("líneas         ", Files.lines(Path.of("notas.txt")).spliterator());
        // endregion
    }
}
