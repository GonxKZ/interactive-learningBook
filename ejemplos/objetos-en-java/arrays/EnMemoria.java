import java.lang.reflect.Field;
import sun.misc.Unsafe;

public class EnMemoria {
    public static void main(String[] args) throws ReflectiveOperationException {
        Field campo = Unsafe.class.getDeclaredField("theUnsafe");
        campo.setAccessible(true);
        Unsafe u = (Unsafe) campo.get(null);
        // region: uso
        int[] v = { 10, 11, 12 };
        for (long sitio = 8; sitio < 28; sitio += 4) {
            System.out.printf("%2d  %08x%n", sitio, u.getInt(v, sitio));
        }
        // endregion
    }
}
