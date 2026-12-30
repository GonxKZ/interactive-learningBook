import java.util.concurrent.CountDownLatch;

/** Memoria de cien mil hilos virtuales dormidos a la vez. */
public class Virtuales {
    static final int CUANTOS = 100_000;

    // region: ocupada
    static long ocupada() throws InterruptedException {
        for (int i = 0; i < 3; i++) {
            System.gc();
            Thread.sleep(50);
        }
        return Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
    }
    // endregion

    // region: hondo
    static void hondo(int niveles, CountDownLatch aviso) {
        if (niveles > 0) {
            hondo(niveles - 1, aviso);
            return;
        }
        try {
            aviso.await();
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
    // endregion

    // region: mide
    static long mide(int niveles) throws InterruptedException {
        var aviso = new CountDownLatch(1);
        var hilos = new Thread[CUANTOS];
        long antes = ocupada();
        for (int i = 0; i < CUANTOS; i++) hilos[i] = Thread.startVirtualThread(() -> hondo(niveles, aviso));
        for (Thread hilo : hilos) while (hilo.getState() != Thread.State.WAITING) Thread.onSpinWait();
        long bytes = (ocupada() - antes) / CUANTOS;
        aviso.countDown();
        for (Thread hilo : hilos) hilo.join();
        return bytes;
    }
    // endregion

    public static void main(String[] args) throws InterruptedException {
        for (int i = 0; i < 3; i++) mide(20);        // para que los métodos ya estén compilados
        for (int niveles : new int[] {0, 10, 50}) {
            System.out.println("a " + niveles + " llamadas de profundidad: " + mide(niveles) + " bytes por hilo virtual");
        }
    }
}
