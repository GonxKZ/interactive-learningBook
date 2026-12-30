import java.lang.management.ManagementFactory;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class Foto {
    static long pedidos() {
        var hilos = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        return hilos.getCurrentThreadAllocatedBytes();
    }

    static void llena(String cual, List<Integer> lista) {
        long antes = pedidos();
        for (int i = 0; i < 10_000; i++) lista.add(7);
        double millones = Math.round((pedidos() - antes) / 1e5) / 10.0;
        System.out.println("diez mil en " + cual + ": " + millones + " millones de bytes");
    }

    public static void main(String[] args) {
        // region: recorre
        var nombres = new CopyOnWriteArrayList<>(List.of("Ada", "Alan", "Grace"));
        for (var nombre : nombres) {
            if (nombre.startsWith("A")) nombres.add(nombre.toUpperCase());
        }
        System.out.println(nombres);
        // endregion
        llena("ArrayList", new ArrayList<>());
        llena("CopyOnWriteArrayList", new CopyOnWriteArrayList<>());
    }
}
