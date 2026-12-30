import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class Archivo {
    // region: corta
    static void corta(String nombre, Stream<String> lineas) {
        Spliterator<String> resto = lineas.spliterator();
        Spliterator<String> trozo = resto.trySplit();
        System.out.println(nombre + cuenta(trozo) + " y " + cuenta(resto));
    }
    // endregion

    static long cuenta(Spliterator<String> lineas) {
        return StreamSupport.stream(lineas, false).count();
    }

    public static void main(String[] args) throws IOException {
        Path numeros = Path.of("numeros.txt");
        Files.write(numeros, IntStream.range(0, 100_000).mapToObj(n -> "" + n).toList());
        // region: archivo
        try (Stream<String> lineas = Files.lines(numeros)) {
            corta("Files.lines     ", lineas);
        }
        try (BufferedReader texto = Files.newBufferedReader(numeros)) {
            corta("BufferedReader  ", texto.lines());
        }
        // endregion
    }
}
