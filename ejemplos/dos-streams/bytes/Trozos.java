import java.io.*;
import java.nio.charset.StandardCharsets;

public class Trozos {
    public static void main(String[] args) throws IOException {
        // region: trozos
        InputStream bytes = new FileInputStream("nota.txt");
        byte[] trozo = new byte[2];
        int cuantos;
        while ((cuantos = bytes.read(trozo)) != -1) {
            System.out.print(new String(trozo, 0, cuantos, StandardCharsets.UTF_8));
        }
        // endregion
        bytes.close();
    }
}
