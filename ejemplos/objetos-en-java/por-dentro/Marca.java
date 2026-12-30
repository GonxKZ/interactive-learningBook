public class Marca {
    static void marca(String cuando, Object o) {
        System.out.printf("%-20s %016x%n", cuando, Mira.U.getLong(o, 0L));
    }

    public static void main(String[] args) {
        // region: uso
        Particula p = new Particula();
        marca("al nacer", p);
        int hash = System.identityHashCode(p);
        System.out.printf("su hash es           %x%n", hash);
        marca("después de pedirlo", p);
        System.out.printf("pedido otra vez      %x%n", System.identityHashCode(p));
        // endregion
    }
}
