import java.lang.ref.Cleaner;

class Turno {
    static final Cleaner LIMPIADOR = Cleaner.create();
    static long empieza;

    // region: turno
    static void encarga(String nombre, int tarda) {
        LIMPIADOR.register(new Object(), () -> {
            espera(tarda);
            System.out.printf("%.1f s  cerrada la %s%n", reloj(), nombre);
        });
        System.gc(); // el objeto ya no lo tiene nadie
        System.out.printf("%.1f s  sobra el objeto de la %s%n", reloj(), nombre);
    }

    public static void main(String[] args) {
        empieza = System.nanoTime();
        encarga("lenta", 2000);
        espera(500);
        encarga("rápida", 0);
        espera(3000);
    }
    // endregion

    static double reloj() {
        return (System.nanoTime() - empieza) / 1e9;
    }

    static void espera(int ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
