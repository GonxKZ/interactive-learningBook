public class Cuenta {
    // region: cifras
    static int cifras(int n) {
        int cuantas = 1;
        while (n >= 10) {
            n /= 10;
            cuantas++;
        }
        return cuantas;
    }
    // endregion

    public static void main(String[] args) {
        int total = 0;
        // region: llama
        for (int vez = 1; vez <= 10_000; vez++) {
            total += cifras(7);
            if (vez % 64 == 0) System.out.println(vez + " llamadas");
        }
        // endregion
    }
}
