import java.lang.ref.Cleaner;
import java.lang.ref.Reference;

class Cierre {
    static final Cleaner LIMPIADOR = Cleaner.create();

    static class Estado implements Runnable {
        volatile boolean abierto = true;

        public void run() {
            abierto = false;
        }
    }

    // region: lector
    static class Lector {
        private final Estado estado = new Estado();

        Lector() {
            LIMPIADOR.register(this, estado);
        }

        String lee() throws InterruptedException {
            var suyo = estado;
            otroHiloLlenaLaMemoria();
            return suyo.abierto ? "leído" : "se ha cerrado a mitad de leer";
        }
    }
    // endregion

    // region: valla
    static class LectorConValla extends Lector {
        @Override
        String lee() throws InterruptedException {
            try {
                return super.lee();
            } finally {
                Reference.reachabilityFence(this);
            }
        }
    }
    // endregion

    static void otroHiloLlenaLaMemoria() throws InterruptedException {
        for (int i = 0; i < 5; i++) {
            System.gc();
            Thread.sleep(50);
        }
    }

    public static void main(String[] args) throws InterruptedException {
        System.out.println("sin valla: " + new Lector().lee());
        System.out.println("con valla: " + new LectorConValla().lee());
    }
}
