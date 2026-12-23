public class Monedero {
    int saldo;

    // region: gasta
    static int gasta(Monedero m, int cuanto) {
        int queda = m.saldo - cuanto;
        if (queda < 0) queda = 0;
        m.saldo = queda;
        return queda;
    }
    // endregion

    public static void main(String[] args) {
        Monedero mio = new Monedero();
        for (int vez = 0; vez < 100_000; vez++) {
            if (vez % 5 == 0) mio.saldo = 8;
            gasta(mio, 3);
        }
        System.out.println(mio.saldo);
    }
}
