import java.io.IOException;
import java.nio.file.*;
import java.util.Set;

/** Un cargador que se ocupa él mismo de unas clases y pregunta a su padre por las demás. */
class Propio extends ClassLoader {
    private final Set<String> suyas;

    Propio(String nombre, String... suyas) {
        super(nombre, Propio.class.getClassLoader());
        this.suyas = Set.of(suyas);
    }

    // region: carga
    @Override protected Class<?> loadClass(String nombre, boolean enlaza) throws ClassNotFoundException {
        if (!suyas.contains(nombre)) return super.loadClass(nombre, enlaza);
        Class<?> ya = findLoadedClass(nombre);
        if (ya != null) return ya;
        try {
            byte[] datos = Files.readAllBytes(Path.of(nombre + ".class"));
            return defineClass(nombre, datos, 0, datos.length);
        } catch (IOException e) {
            throw new ClassNotFoundException(nombre, e);
        }
    }
    // endregion
}
