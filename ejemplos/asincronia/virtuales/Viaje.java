import java.util.Set;
import java.util.concurrent.ConcurrentSkipListSet;

/** Por qué hilos del sistema pasa un hilo virtual que se duerme veinte veces. */
public class Viaje {
    // region: portador
    static String portador() {
        String yo = Thread.currentThread().toString();      // VirtualThread[#29]/runnable@ForkJoinPool-1-worker-1
        return yo.substring(yo.indexOf("worker"));
    }
    // endregion

    // region: viaja
    static void viaja(Set<String> portadores) {
        try {
            for (int i = 0; i < 20; i++) {
                portadores.add(portador());
                Thread.sleep(1);
            }
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
    // endregion

    public static void main(String[] args) throws InterruptedException {
        // region: principal
        var hilos = new Thread[100];
        var suyos = new ConcurrentSkipListSet<String>();
        var todos = new ConcurrentSkipListSet<String>();
        for (int i = 0; i < hilos.length; i++) {
            Set<String> donde = i == 0 ? suyos : todos;
            hilos[i] = Thread.startVirtualThread(() -> viaja(donde));
        }
        for (Thread hilo : hilos) hilo.join();
        System.out.println("el primero ha pasado por " + suyos);
        System.out.println("los otros 99, por " + todos.size() + " hilos del sistema");
        // endregion
    }
}
