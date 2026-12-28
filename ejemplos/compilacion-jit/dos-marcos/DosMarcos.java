public class DosMarcos {
    // region: cobra
    static double precio(double horas) {
        if (horas > 24) return 40;
        return 2 * horas;
    }

    static double cobra(double[] horas) {
        double total = 0;
        for (double cada : horas) total += precio(cada);
        return total;
    }
    // endregion

    public static void main(String[] args) {
        // region: main
        double[] horas = new double[1000];
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += cobra(horas);

        horas[500] = 30;
        System.out.println(cobra(horas));
        // endregion
    }
}
