public class Caja {
    // region: caja
    Object dentro;
    int veces;

    static void pon(Caja caja, Object que) {
        caja.dentro = que;
    }

    static Object lee(Caja caja) {
        return caja.dentro;
    }
    // endregion

    public static void main(String[] args) {
        Caja[] cajas = new Caja[64];
        for (int i = 0; i < 64; i++) cajas[i] = new Caja();
        int vacias = 0;
        for (int i = 0; i < 100_000; i++) {
            pon(cajas[i % 64], cajas[(i + 7) % 64]);
            if (lee(cajas[i % 64]) == null) vacias++;
        }
        if (vacias > 0) throw new AssertionError(vacias);
    }
}
