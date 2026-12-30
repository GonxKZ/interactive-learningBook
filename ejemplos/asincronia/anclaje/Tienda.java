import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

/** Una tienda que guarda los precios que ya ha pedido. */
public class Tienda {
    // region: pide
    static int pide(String cosa) {              // una petición por la red
        try {
            Thread.sleep(50);
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
        return cosa.length();
    }
    // endregion

    // region: precio
    static final Map<String, Integer> precios = new HashMap<>();

    static synchronized int precio(String cosa) {
        Integer guardado = precios.get(cosa);
        if (guardado != null) return guardado;
        int nuevo = pide(cosa);
        precios.put(cosa, nuevo);
        return nuevo;
    }
    // endregion

    // region: otro
    static final ConcurrentHashMap<String, Integer> otros = new ConcurrentHashMap<>();

    static int otroPrecio(String cosa) {
        return otros.computeIfAbsent(cosa, Tienda::pide);
    }
    // endregion

    // region: bien
    static final ReentrantLock cerrojo = new ReentrantLock();

    static int buenPrecio(String cosa) {
        cerrojo.lock();
        try {
            return precios.computeIfAbsent(cosa, Tienda::pide);
        } finally {
            cerrojo.unlock();
        }
    }
    // endregion

    static void prueba(String nombre, Runnable compra) throws InterruptedException {
        System.out.println(nombre);
        Thread.startVirtualThread(compra).join();
    }

    public static void main(String[] args) throws InterruptedException {
        prueba("synchronized", () -> precio("pan"));
        prueba("computeIfAbsent", () -> otroPrecio("pan"));
        prueba("ReentrantLock", () -> buenPrecio("queso"));
    }
}
