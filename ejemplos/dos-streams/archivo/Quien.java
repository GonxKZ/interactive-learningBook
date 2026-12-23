import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.stream.*;

public class Quien {
    static void abiertos(String cuando) {
        System.out.println(new File("/proc/self/fd").list().length + " descriptores " + cuando);
    }

    public static void main(String[] args) throws IOException {
        abiertos("al empezar");
        // region: quien
        BufferedReader texto = new BufferedReader(
            new InputStreamReader(new FileInputStream("notas.txt"), StandardCharsets.UTF_8));
        try (Stream<String> renglones = texto.lines()) {
            System.out.println(renglones.count() + " líneas");
        }
        abiertos("con la tubería cerrada");
        texto.close();
        abiertos("con el lector cerrado");
        // endregion
    }
}
