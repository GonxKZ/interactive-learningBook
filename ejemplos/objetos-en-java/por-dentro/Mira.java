import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import sun.misc.Unsafe;

/** Lee un objeto directamente de la memoria. Es lo que hace JOL, reducido a lo que se usa en el capítulo. */
class Mira {
    // region: unsafe
    static final Unsafe U = coge();

    private static Unsafe coge() {
        try {
            Field campo = Unsafe.class.getDeclaredField("theUnsafe");
            campo.setAccessible(true);
            return (Unsafe) campo.get(null);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
    // endregion

    /** Los campos que tiene cada objeto de una clase, con los que hereda, por orden de sitio. */
    static List<Field> campos(Class<?> clase) {
        List<Field> todos = new ArrayList<>();
        for (Class<?> c = clase; c != null; c = c.getSuperclass()) {
            for (Field campo : c.getDeclaredFields()) {
                if (!Modifier.isStatic(campo.getModifiers())) {
                    todos.add(campo);
                }
            }
        }
        todos.sort(Comparator.comparingLong(U::objectFieldOffset));
        return todos;
    }

    static int mide(Class<?> tipo) {
        if (tipo == long.class || tipo == double.class) return 8;
        if (tipo == int.class || tipo == float.class) return 4;
        if (tipo == short.class || tipo == char.class) return 2;
        if (tipo == byte.class || tipo == boolean.class) return 1;
        return U.arrayIndexScale(Object[].class);      // lo que ocupa aquí una referencia
    }

    static class SoloUnByte {
        byte b;
    }

    /** Donde acaba la cabecera, que es donde se pone el primer byte que haya que guardar. */
    static long cabecera() {
        return U.objectFieldOffset(campos(SoloUnByte.class).get(0));
    }

    // region: pinta
    static void pinta(Object o) {
        System.out.printf("%4d  %-10s %016x%n", 0, "marca", U.getLong(o, 0L));
        if (cabecera() == 12) {
            System.out.printf("%4d  %-10s %08x%n", 8, "clase", U.getInt(o, 8L));
        }
        long libre = cabecera();
        for (Field campo : campos(o.getClass())) {
            long sitio = U.objectFieldOffset(campo);
            if (sitio > libre) {
                System.out.printf("%4d  (%d sin usar)%n", libre, sitio - libre);
            }
            String dentro = switch (mide(campo.getType())) {
                case 8 -> "%016x".formatted(U.getLong(o, sitio));
                case 4 -> "%08x".formatted(U.getInt(o, sitio));
                case 2 -> "%04x".formatted(U.getShort(o, sitio));
                default -> "%02x".formatted(U.getByte(o, sitio));
            };
            System.out.printf("%4d  %-10s %s%n", sitio, campo.getName(), dentro);
            libre = sitio + mide(campo.getType());
        }
        System.out.printf("%4d%n", libre);
    }
    // endregion

    /** Solo dónde está cada cosa, sin los valores. */
    static void sitios(Class<?> clase) {
        StringBuilder linea = new StringBuilder("cabecera 0 a " + (cabecera() - 1));
        for (Field campo : campos(clase)) {
            linea.append(", %s %d".formatted(campo.getName(), U.objectFieldOffset(campo)));
        }
        System.out.println(linea);
    }
}
