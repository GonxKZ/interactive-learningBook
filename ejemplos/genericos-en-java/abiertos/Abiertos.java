import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

public class Abiertos {
    public static void main(String[] args) throws Exception {
        List<String> titulos = List.of("Una red de máquinas", "Núcleos");
        Path archivo = Path.of("titulos.txt");
        Files.write(archivo, titulos);
        // region: uso
        List<Stream<String>> guardados = new ArrayList<>();
        for (int i = 0; i < 1000; i++)
            guardados.add(titulos.stream());
        System.out.println("de la lista, " + guardados.size());
        for (int i = 0; i < 1000; i++)
            guardados.add(Files.lines(archivo));
        System.out.println("del archivo, " + guardados.size());
        // endregion
    }
}
