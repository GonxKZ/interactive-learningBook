public class Muda {
    static class Caja {
        Particula dentro;
    }

    // region: cuenta
    static void cuenta(String cuando, Caja caja) {
        long sitio = Mira.U.objectFieldOffset(Mira.campos(Caja.class).get(0));
        long numero = Integer.toUnsignedLong(Mira.U.getInt(caja, sitio));
        long direccion = numero * 8;
        System.out.printf("%s: la referencia vale %08x, y por ocho, %x%n", cuando, numero, direccion);
        System.out.printf("  en %x hay un 7:  %b%n", direccion + 12, Mira.U.getInt(direccion + 12) == 7);
        System.out.printf("  hash %x%n", System.identityHashCode(caja.dentro));
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        Caja caja = new Caja();
        caja.dentro = new Particula();
        caja.dentro.id = 7;
        Particula otra = caja.dentro;
        cuenta("antes", caja);
        System.gc();
        cuenta("después", caja);
        System.out.println("la misma: " + (otra == caja.dentro));
        // endregion
    }
}
