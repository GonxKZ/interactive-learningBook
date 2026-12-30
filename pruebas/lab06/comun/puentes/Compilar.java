import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.spi.ToolProvider;

/** Compila cada programa en su carpeta y escribe lo que ve `javap`, o que no compila. */
public class Compilar {
    public static void main(String[] argumentos) throws Exception {
        ToolProvider javac = ToolProvider.findFirst("javac").orElseThrow();
        ToolProvider javap = ToolProvider.findFirst("javap").orElseThrow();
        for (String carpeta : argumentos) {
            System.out.println("== " + carpeta);
            PrintWriter nadie = new PrintWriter(new StringWriter());
            if (javac.run(nadie, nadie, "-d", carpeta, carpeta + "/Programa.java") != 0) {
                System.out.println("no compila");
                continue;
            }
            List<String> clases = new ArrayList<>(List.of("-v", "-p"));
            try (var archivos = Files.list(Path.of(carpeta))) {
                archivos.map(Path::toString).filter(uno -> uno.endsWith(".class")).sorted().forEach(clases::add);
            }
            javap.run(System.out, System.err, clases.toArray(String[]::new));
        }
    }
}
