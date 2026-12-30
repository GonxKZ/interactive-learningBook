import java.lang.management.ManagementFactory;

public class Enseguida {
    // region: compartida
    record Tarifas(long cafe, long tostada, long desayuno) {}

    static volatile Tarifas vigente = nueva(0);
    static volatile boolean cerrado = false;

    static Tarifas nueva(long subida) {
        long cafe = 130 + subida % 50, tostada = 170 + subida % 30;
        return new Tarifas(cafe, tostada, cafe + tostada);
    }

    static void subeLosPrecios(int veces) {
        for (int k = 1; k <= veces; k++) vigente = nueva(k);
    }
    // endregion

    static long mal = 0;

    public static void main(String[] args) throws InterruptedException {
        // region: caja
        Thread caja = new Thread(() -> {
            while (!cerrado) {
                Tarifas t = vigente;
                if (t.cafe() + t.tostada() != t.desayuno()) mal++;
            }
        });
        // endregion
        caja.start();
        subeLosPrecios(100_000_000);
        cerrado = true;
        caja.join();
        System.out.println("notas que no suman: " + mal);
        var recolectores = ManagementFactory.getGarbageCollectorMXBeans();
        long veces = recolectores.stream()
            .mapToLong(r -> r.getCollectionCount()).sum();
        System.out.println("veces que ha pasado el recolector: " + veces);
    }
}
