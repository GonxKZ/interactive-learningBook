import java.io.FileInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

class Numeros {
    public static void main(String[] args) throws IOException {
        try (var archivo = new FileInputStream("saludo.txt")) {
            for (int n = 0; n < 6; n++) {
                Path numero = Path.of("/proc/self/fd/" + n);
                boolean ocupado = Files.isSymbolicLink(numero);
                System.out.println(n + "  " + (ocupado ? Files.readSymbolicLink(numero) : "libre"));
            }
        }
    }
}
