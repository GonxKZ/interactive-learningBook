public class Vuelve {
    record Vec(double x, double y) {}

    // region: vuelve
    static Vec guardado;

    static double prueba(double x, boolean loQuiero) {
        Vec v = new Vec(x, 1);
        if (loQuiero) guardado = v;
        return v.x + v.y;
    }
    // endregion

    public static void main(String[] args) {
        // region: main
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += prueba(vez, false);

        total += prueba(1944, true);
        System.out.println(guardado);
        // endregion
    }
}
