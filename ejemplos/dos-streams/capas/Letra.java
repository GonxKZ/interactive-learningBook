import java.io.*;
import java.nio.charset.StandardCharsets;

public class Letra {
    public static void main(String[] args) throws IOException {
        // region: letra
        Reader letras = new InputStreamReader(new FileInputStream("datos.bin"), StandardCharsets.UTF_8);
        letras.read();
        // endregion
        letras.close();
    }
}
