import java.util.concurrent.locks.ReentrantLock;

/** Un solo hilo del sistema, y dos hilos virtuales. */
public class Ancla {
    static void duerme() {
        try {
            Thread.sleep(200);
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }

    static void tarea() {
        System.out.println("  la primera se duerme");
        duerme();
        System.out.println("  la primera despierta");
    }

    // region: monitor
    static final Object monitor = new Object();

    static void conSynchronized() {
        synchronized (monitor) {
            tarea();
        }
    }
    // endregion

    // region: cerrojo
    static final ReentrantLock cerrojo = new ReentrantLock();

    static void conReentrantLock() {
        cerrojo.lock();
        try {
            tarea();
        } finally {
            cerrojo.unlock();
        }
    }
    // endregion

    static void prueba(String nombre, Runnable primera) throws InterruptedException {
        System.out.println(nombre);
        // region: dos
        Thread una = Thread.startVirtualThread(primera);
        Thread otra = Thread.startVirtualThread(() -> System.out.println("  la segunda, que no usa el cerrojo"));
        // endregion
        una.join();
        otra.join();
    }

    public static void main(String[] args) throws InterruptedException {
        prueba("ReentrantLock", Ancla::conReentrantLock);
        prueba("synchronized", Ancla::conSynchronized);
    }
}
