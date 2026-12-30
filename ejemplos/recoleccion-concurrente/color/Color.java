import sun.misc.Unsafe;

class Color {
    static class Caja {
        Object dentro = new Object();
    }

    static final Unsafe U;
    static final long CAMPO;

    static {
        try {
            var suyo = Unsafe.class.getDeclaredField("theUnsafe");
            suyo.setAccessible(true);
            U = (Unsafe) suyo.get(null);
            CAMPO = U.objectFieldOffset(Caja.class.getDeclaredField("dentro"));
        } catch (ReflectiveOperationException e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    // region: mirar
    static void mira(String cuando, Caja caja) {
        long bits = U.getLong(caja, CAMPO);
        System.out.printf("%-24s", cuando);
        for (int i = 48; i >= 0; i -= 16) System.out.printf(" %04x", bits >>> i & 0xffff);
        System.out.println();
    }

    public static void main(String[] args) {
        var caja = new Caja();
        mira("recién creado", caja);
        for (int i = 1; i <= 3; i++) {
            System.gc();
            mira("después de recolectar", caja);
            caja.dentro.hashCode();
            mira("después de leerlo", caja);
        }
    }
    // endregion
}
