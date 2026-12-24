import java.io.IOException;

class Recoge {
    public static void main(String[] args) {
        int cada = Integer.parseInt(args[0]);
        int abiertos = 0;
        try {
            // region: recoge
            for (; abiertos < 1000; abiertos++) {
                if (abiertos % cada == cada - 1) System.gc();
                Abre.lee("saludo.txt");
            }
            // endregion
            System.out.println("abiertos los 1000");
        } catch (IOException e) {
            System.out.println("abiertos " + abiertos + ", y el siguiente falla");
        }
    }
}
