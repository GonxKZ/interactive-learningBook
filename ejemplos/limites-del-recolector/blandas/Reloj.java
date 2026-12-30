import java.lang.ref.SoftReference;

class Reloj {
    static byte[] ocupa;

    public static void main(String[] args) throws InterruptedException {
        ocupa = new byte[Integer.parseInt(args[0]) << 20];
        System.gc();
        // region: reloj
        var olvidada = new SoftReference<>(new byte[1 << 20]);
        var usada = new SoftReference<>(new byte[1 << 20]);
        long empieza = System.nanoTime();
        while (!olvidada.refersTo(null)) {
            Thread.sleep(50);
            usada.get();
            System.gc();
        }
        double segundos = (System.nanoTime() - empieza) / 1e9;
        // endregion
        var maquina = Runtime.getRuntime();
        long libres = maquina.maxMemory() - maquina.totalMemory() + maquina.freeMemory();
        System.out.printf("con %3d MiB libres, la olvidada aguanta %.1f s y la usada %s%n",
            libres >> 20, segundos, usada.refersTo(null) ? "tampoco está" : "sigue");
    }
}
