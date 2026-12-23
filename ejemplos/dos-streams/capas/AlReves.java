import java.io.*;
import java.nio.charset.StandardCharsets;

public class AlReves {
    static Reader abre() throws IOException {
        var archivo = new FileInputStream("nota.txt");
        // region: al-reves
        return new InputStreamReader(new BufferedReader(archivo), StandardCharsets.UTF_8);
        // endregion
    }
}
