import java.nio.file.*;
import java.util.*;

/** Carga la misma clase muchas veces, cada una con un cargador nuevo. */
public class Llena {
    static class Suelto extends ClassLoader {
        Class<?> define(byte[] datos) { return defineClass("Clase", datos, 0, datos.length); }
    }

    // region: principal
    public static void main(String[] args) throws Exception {
        byte[] datos = Files.readAllBytes(Path.of("Clase.class"));
        boolean guarda = args[0].equals("guarda");
        List<Class<?>> todas = new ArrayList<>();
        int cuantas = 0;
        try {
            while (cuantas < 30_000) {
                Class<?> nueva = new Suelto().define(datos);
                cuantas++;
                if (guarda) todas.add(nueva);
            }
            System.out.println("cargada " + cuantas + " veces");
        } catch (OutOfMemoryError e) {
            todas.clear();
            System.out.println("a las " + cuantas / 1000 + " mil y pico, " + e);
        }
    }
    // endregion
}
