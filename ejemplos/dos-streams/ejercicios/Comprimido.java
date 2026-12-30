import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.stream.*;
import java.util.zip.GZIPInputStream;

public class Comprimido {
    public static void main(String[] args) throws IOException {
        // region: comprimido
        try (BufferedReader texto = new BufferedReader(
                new InputStreamReader(
                    new GZIPInputStream(new FileInputStream("notas.gz")), StandardCharsets.UTF_8))) {
            System.out.println(texto.lines().filter(nota -> nota.length() == 2).count());
        }
        // endregion
    }
}
