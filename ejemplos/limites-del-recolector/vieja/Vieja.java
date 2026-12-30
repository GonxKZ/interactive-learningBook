import java.lang.management.ManagementFactory;
import java.lang.ref.WeakReference;

class Vieja {
    static byte[] basura;

    // region: vieja
    public static void main(String[] args) {
        byte[] foto = new byte[10_000];
        var debil = new WeakReference<>(foto);
        if (args.length > 0) System.gc(); // la foto sobrevive y pasa con los viejos
        foto = null;
        long habia = recogidas();
        while (recogidas() < habia + 20) basura = new byte[10_000];
        System.out.println("después de 20 recogidas: " + (debil.refersTo(null) ? "null" : "está"));
        System.gc(); // esta mira también a los viejos
        System.out.println("después de mirarlo todo: " + (debil.refersTo(null) ? "null" : "está"));
    }
    // endregion

    static long recogidas() {
        long veces = 0;
        for (var uno : ManagementFactory.getGarbageCollectorMXBeans()) veces += uno.getCollectionCount();
        return veces;
    }
}
