import java.util.Random;

public class Tarjetas {
    static byte[] basura;

    // region: escribe
    public static void main(String[] args) {
        Object[] viejo = new Object[4_000_000];
        System.gc();  // el array ya es viejo
        Random azar = new Random(7);
        int escrituras = args[0].equals("ninguna") ? 0 : 1000;
        for (int i = 0; i < escrituras; i++) {
            int donde = args[0].equals("seguidas") ? i : azar.nextInt(viejo.length);
            viejo[donde] = new int[1];
        }
        for (int i = 0; i < 100_000; i++) basura = new byte[1000];
        System.out.println(viejo.length);
    }
    // endregion
}
