public class Pon {
    // region: pon
    static class Caja {
        Object dentro;
        int veces;
    }

    static void pon(Caja caja, Object que) {
        caja.dentro = que;
    }

    static void ponEn(Object[] sitios, int i, Object que) {
        sitios[i] = que;
    }

    static void cuenta(Caja caja, int veces) {
        caja.veces = veces;
    }
    // endregion

    public static void main(String[] args) {
        Caja[] cajas = new Caja[64];
        for (int i = 0; i < 64; i++) cajas[i] = new Caja();
        Object[] sitios = new Object[64];
        for (int i = 0; i < 100_000; i++) {
            pon(cajas[i % 64], cajas[(i + 7) % 64]);
            cuenta(cajas[i % 64], i);
            ponEn(sitios, i % 64, cajas[i % 64]);
        }
        System.out.println(cajas[3].dentro == cajas[10]);
    }
}
