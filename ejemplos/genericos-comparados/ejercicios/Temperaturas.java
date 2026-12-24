import java.util.ArrayList;

class Temperaturas {
    static long ocupado() {
        for (int i = 0; i < 5; ++i) System.gc();
        Runtime r = Runtime.getRuntime();
        return r.totalMemory() - r.freeMemory();
    }

    public static void main(String[] args) {
        int cuantas = 2_000_000;
        long antes = ocupado();
        ArrayList<Double> lista = new ArrayList<>(cuantas);
        for (int i = 0; i < cuantas; ++i) lista.add(i / 10.0);
        long conCajas = ocupado() - antes;
        double[] suelta = new double[cuantas];
        long sinCajas = ocupado() - antes - conCajas;
        System.out.println(Math.round(conCajas / 1e6) + " MB con cajas");
        System.out.println(Math.round(sinCajas / 1e6) + " MB sin ellas");
        System.err.println(lista.size() + suelta.length);
    }
}
