import java.io.*;
import java.nio.file.*;
import java.util.stream.*;

public class Lineas {
    // region: abiertos
    static void abiertos(String cuando) {
        System.out.println(new File("/proc/self/fd").list().length + " descriptores " + cuando);
    }
    // endregion

    public static void main(String[] args) throws IOException {
        abiertos("al empezar");
        // region: lineas
        Stream<String> lineas = Files.lines(Path.of("notas.txt"));
        System.out.println(lineas.count() + " líneas");
        abiertos("después de contar");
        lineas.close();
        abiertos("después de cerrar");
        // endregion

        // region: con-try
        try (Stream<String> otras = Files.lines(Path.of("notas.txt"))) {
            System.out.println(otras.filter(nota -> nota.endsWith("i")).toList());
        }
        abiertos("al salir del try");
        // endregion
    }
}
