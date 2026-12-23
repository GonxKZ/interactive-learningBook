public class Escribe {
    static Object[] sitios = new Object[1 << 20];
    static Object[] cosas = new Object[1 << 10];

    // region: llena
    static void llena(Object[] sitios, Object[] cosas) {
        for (int i = 0; i < sitios.length; i++) sitios[i] = cosas[i & 1023];
    }
    // endregion

    public static void main(String[] args) {
        System.gc();  // sitios ya es viejo
        for (int i = 0; i < cosas.length; i++) cosas[i] = new int[1];
        long mejor = Long.MAX_VALUE;
        for (int vez = 0; vez < 400; vez++) {
            long antes = System.nanoTime();
            llena(sitios, cosas);
            mejor = Math.min(mejor, System.nanoTime() - antes);
        }
        System.out.printf("%.2f%n", mejor / (double) sitios.length);
    }
}
