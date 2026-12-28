import java.lang.reflect.Field;
import java.util.*;
import sun.misc.Unsafe;

public class Orden {
    record Punto(int x) {}

    static Unsafe unsafe;
    static byte[] basura;

    // region: juntos
    /** De cada mil parejas de vecinos en el array, cuántas están pegadas en la memoria. Un punto ocupa 16 bytes. */
    static void mira(String cuando, Punto[] todos) {
        long pegadas = 0;
        for (int i = 1; i < todos.length; i++) {
            if (Math.abs(direccion(todos, i) - direccion(todos, i - 1)) == 16) pegadas++;
        }
        System.out.println(cuando + Math.round(1000.0 * pegadas / todos.length));
    }
    // endregion

    static long direccion(Object[] array, int i) {
        return unsafe.getInt(array, 16L + 4L * i) & 0xFFFFFFFFL;
    }

    public static void main(String[] args) throws ReflectiveOperationException {
        Field campo = Unsafe.class.getDeclaredField("theUnsafe");
        campo.setAccessible(true);
        unsafe = (Unsafe) campo.get(null);
        // region: baraja
        Punto[] todos = new Punto[1_000_000];
        for (int i = 0; i < todos.length; i++) todos[i] = new Punto(i);
        mira("recién creados: ", todos);
        Collections.shuffle(Arrays.asList(todos), new Random(7));
        mira("barajados:      ", todos);
        if (args[0].equals("entera")) System.gc();
        else for (int i = 0; i < 300; i++) basura = new byte[1_000_000];
        mira("tras recoger:   ", todos);
        // endregion
    }
}
