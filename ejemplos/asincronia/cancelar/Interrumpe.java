/** En Java se interrumpe a un hilo, y se entera cuando se duerme. */
public class Interrumpe {
    // region: usa
    static void usa() {
        System.out.println("abre la conexión");
        try {
            Thread.sleep(10_000);
            System.out.println("ha acabado");
        } catch (InterruptedException e) {
            System.out.println("interrumpida mientras dormía");
        } finally {
            System.out.println("la cierra");
        }
    }
    // endregion

    // region: calcula
    static void calcula() {
        long suma = 0;
        for (long i = 0; i < 500_000_000L; i++) suma += i ^ (suma << 1);
        System.out.println("la cuenta ha llegado al final, y da " + suma);
        System.out.println("¿le habían avisado? " + Thread.currentThread().isInterrupted());
    }
    // endregion

    // region: principal
    public static void main(String[] args) throws InterruptedException {
        for (Runnable trabajo : new Runnable[] {Interrumpe::usa, Interrumpe::calcula}) {
            Thread hilo = Thread.startVirtualThread(trabajo);
            Thread.sleep(100);
            hilo.interrupt();
            hilo.join();
        }
    }
    // endregion
}
