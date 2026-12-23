import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.stream.*;

public class Suma {
    public static void main(String[] args) throws IOException {
        // region: linea
        InputStream archivo = new FileInputStream("masas.txt");
        BufferedReader texto = new BufferedReader(new InputStreamReader(archivo, StandardCharsets.UTF_8));
        Stream<String> renglones = texto.lines();
        double total = renglones.mapToDouble(Double::parseDouble).sum();
        // endregion
        System.out.println(total);
        texto.close();
    }
}
