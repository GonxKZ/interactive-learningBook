import java.io.*;
import java.nio.charset.StandardCharsets;

public class Bytes {
    public static void main(String[] args) throws IOException {
        // region: leer
        InputStream bytes = new FileInputStream("nota.txt");
        int b;
        while ((b = bytes.read()) != -1) System.out.print(b + " ");
        System.out.println();

        Reader letras = new InputStreamReader(new FileInputStream("nota.txt"), StandardCharsets.UTF_8);
        int c;
        while ((c = letras.read()) != -1) System.out.print(c + " ");
        System.out.println();
        // endregion
        bytes.close();
        letras.close();
    }
}
