// Cada hilo levanta su bandera y mira la del otro. Cuántas veces no ve
// ninguno la del otro.
import java.util.concurrent.atomic.AtomicInteger;

class Banderas {
    static int a, b, vioA, vioB;
    static volatile int va, vb;
    static final int RONDAS = 1_000_000;

    interface Ronda { void corre(boolean primero); }

    static int ningunoVe(Ronda ronda, Runnable limpia) throws InterruptedException {
        var turno = new AtomicInteger();
        int[] malas = {0};
        var otro = new Thread(() -> {
            for (int i = 0; i < RONDAS; i++) {
                while (turno.get() != 3 * i + 1) {}
                ronda.corre(false);
                turno.incrementAndGet();
                while (turno.get() < 3 * i + 3) {}
            }
        });
        otro.start();
        for (int i = 0; i < RONDAS; i++) {
            turno.set(3 * i + 1);
            ronda.corre(true);
            while (turno.get() != 3 * i + 2) {}
            if (vioA == 0 && vioB == 0) malas[0]++;
            limpia.run();
            turno.set(3 * i + 3);
        }
        otro.join();
        return malas[0];
    }

    public static void main(String[] nada) throws InterruptedException {
        int corrientes = ningunoVe(primero -> {
            if (primero) { a = 1; vioB = b; } else { b = 1; vioA = a; }
        }, () -> { a = 0; b = 0; });
        int volatiles = ningunoVe(primero -> {
            if (primero) { va = 1; vioB = vb; } else { vb = 1; vioA = va; }
        }, () -> { va = 0; vb = 0; });
        System.out.println("de un millón de rondas, ninguno ve al otro en");
        System.out.println("corriente  " + corrientes);
        System.out.println("volatile   " + volatiles);
    }
}
