import java.util.concurrent.CountDownLatch;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.LongAdder;

public class Buzones {
    static final int ACTORES = 100_000, MENSAJES = 10;

    // region: actor
    static class Contador implements Runnable {
        private final LinkedBlockingQueue<Integer> buzon = new LinkedBlockingQueue<>();
        private int cuenta = 0;

        void envia(int n) { buzon.add(n); }

        public void run() {
            try {
                for (int n = buzon.take(); n != 0; n = buzon.take()) cuenta += n;
                total.add(cuenta);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                terminados.countDown();
            }
        }
    }
    // endregion

    static final LongAdder total = new LongAdder();
    static final CountDownLatch terminados = new CountDownLatch(ACTORES);

    static long ocupada() {
        for (int i = 0; i < 3; i++) System.gc();
        return Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
    }

    public static void main(String[] args) throws InterruptedException {
        var actores = new Contador[ACTORES];
        long antes = ocupada();
        for (int i = 0; i < ACTORES; i++) {
            actores[i] = new Contador();
            Thread.startVirtualThread(actores[i]);
        }
        Thread.sleep(500);
        long esperando = (ocupada() - antes) / ACTORES;
        for (int m = 1; m <= MENSAJES; m++)
            for (var actor : actores) actor.envia(m);
        for (var actor : actores) actor.envia(0);
        terminados.await();
        System.out.println(ACTORES + " actores, suma " + total.sum());
        System.out.println("cada uno, esperando con el buzón vacío: unos " + esperando + " bytes");
    }
}
