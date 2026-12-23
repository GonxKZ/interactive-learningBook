import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;

public class Rota {
    public static void main(String[] args) throws IOException {
        // region: rota
        Path vieja = Path.of("vieja.txt");  // «año» en Latin-1, 61 F1 6F
        BufferedReader capas = new BufferedReader(new InputStreamReader(new FileInputStream("vieja.txt"), StandardCharsets.UTF_8));
        System.out.println(capas.lines().toList());
        System.out.println(Files.lines(vieja).toList());
        // endregion
    }
}
