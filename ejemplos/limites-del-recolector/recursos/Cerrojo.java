import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

class Cerrojo {
    // region: cerrojo
    static final ReentrantLock cerrojo = new ReentrantLock();

    static void cobra(String importe) {
        cerrojo.lock();
        int euros = Integer.parseInt(importe);
        System.out.println("cobrados " + euros);
        cerrojo.unlock();
    }
    // endregion

    public static void main(String[] args) throws InterruptedException {
        var caja = new Thread(() -> cobra("12,50"), "caja");
        caja.setUncaughtExceptionHandler((hilo, e) -> System.out.println("se acaba el hilo " + hilo.getName() + ": " + e.getMessage()));
        caja.start();
        caja.join();
        System.gc();
        boolean libre = cerrojo.tryLock(2, TimeUnit.SECONDS);
        System.out.println(libre ? "el cerrojo está libre" : "dos segundos después de recoger: " + cerrojo);
    }
}
