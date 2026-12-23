public class Parar {
    static volatile boolean empezado;

    // region: bucles
    static double conInt(int vueltas) {
        double suma = 0;
        for (int i = 1; i < vueltas; i++) suma += 1.0 / i;
        return suma;
    }

    static double conLong(long vueltas) {
        double suma = 0;
        for (long i = 1; i < vueltas; i++) suma += 1.0 / i;
        return suma;
    }

    static double conPaso(int vueltas, int paso) {
        double suma = 0;
        for (int i = 1; i < vueltas; i += paso) suma += 1.0 / i;
        return suma;
    }
    // endregion

    static double hace(String cual, int vueltas, int paso) {
        return switch (cual) {
            case "int" -> conInt(vueltas);
            case "long" -> conLong(vueltas);
            default -> conPaso(vueltas, paso);
        };
    }

    public static void main(String[] args) throws InterruptedException {
        String cual = args[0];
        for (int i = 0; i < 20_000; i++) hace(cual, 1000, 1 + i % 2);  // para que se compile
        // region: carrera
        Thread otro = new Thread(() -> {
            empezado = true;
            System.out.printf("suma: %.3f%n", hace(cual, 600_000_000, 1));
        });
        otro.start();
        while (!empezado) Thread.onSpinWait();
        Thread.sleep(100);
        long antes = System.nanoTime();
        System.gc();
        long recoger = System.nanoTime() - antes;
        otro.join();
        long todo = System.nanoTime() - antes;
        System.out.println(recoger > todo / 2 ? "ha esperado a que acabara el bucle" : "no ha esperado");
        // endregion
    }
}
