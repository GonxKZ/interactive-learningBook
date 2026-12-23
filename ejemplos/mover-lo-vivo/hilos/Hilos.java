import java.lang.reflect.Field;
import java.util.concurrent.CyclicBarrier;
import sun.misc.Unsafe;

public class Hilos {
    record Punto(int x) {}

    static Unsafe unsafe;

    // region: crea
    static void crea(CyclicBarrier salida, Punto[] suyos) {
        try {
            salida.await();
        } catch (Exception nadie) {
            throw new IllegalStateException(nadie);
        }
        for (int i = 0; i < suyos.length; i++) suyos[i] = new Punto(i);
    }
    // endregion

    static long pegadas(Punto[] suyos) {
        long pegadas = 0;
        for (int i = 1; i < suyos.length; i++) {
            if (unsafe.getInt(suyos, 16L + 4L * i) - unsafe.getInt(suyos, 12L + 4L * i) == 16) pegadas++;
        }
        return Math.round(1000.0 * pegadas / suyos.length);
    }

    public static void main(String[] args) throws Exception {
        Field campo = Unsafe.class.getDeclaredField("theUnsafe");
        campo.setAccessible(true);
        unsafe = (Unsafe) campo.get(null);
        CyclicBarrier salida = new CyclicBarrier(2);
        Punto[] uno = new Punto[1_000_000], otro = new Punto[1_000_000];
        Thread hilo = new Thread(() -> crea(salida, uno));
        hilo.start();
        crea(salida, otro);
        hilo.join();
        System.out.println("de cada mil parejas, pegadas: " + pegadas(uno) + " y " + pegadas(otro));
    }
}
