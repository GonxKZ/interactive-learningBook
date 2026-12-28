public class Nada {
    // region: mide
    static void raices() {
        for (int i = 0; i < 1000; i++) Math.sqrt(i);
    }

    static double raicesSumadas() {
        double total = 0;
        for (int i = 0; i < 1000; i++) total += Math.sqrt(i);
        return total;
    }
    // endregion

    public static void main(String[] args) {
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) {
            raices();
            total += raicesSumadas();
        }
        System.out.println(total);
    }
}
