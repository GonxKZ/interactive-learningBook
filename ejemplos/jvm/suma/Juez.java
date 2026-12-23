import java.io.IOException;
import java.nio.file.*;

/** Pide a la JVM que inicialice cada clase de una carpeta, y apunta si la acepta. */
public class Juez {
    static class Cargador extends ClassLoader {
        Class<?> define(byte[] datos) { return defineClass(null, datos, 0, datos.length); }
    }

    public static void main(String[] args) throws IOException {
        try (var archivos = Files.list(Path.of(args[0]))) {
            for (Path uno : archivos.sorted().toList()) {
                System.out.println(uno.getFileName() + " " + (vale(Files.readAllBytes(uno)) ? "vale" : "no"));
            }
        }
    }

    static boolean vale(byte[] datos) {
        try {
            Class<?> clase = new Cargador().define(datos);
            Class.forName(clase.getName(), true, clase.getClassLoader());
            return true;
        } catch (LinkageError | ClassNotFoundException e) {
            return false;
        }
    }
}
