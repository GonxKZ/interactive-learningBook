import com.sun.management.ThreadMXBean;
import java.io.FileInputStream;
import java.io.IOException;
import java.lang.management.ManagementFactory;

class Pesa {
    // region: pesa
    public static void main(String[] args) throws IOException {
        var hilo = (ThreadMXBean) ManagementFactory.getThreadMXBean();
        abre(1);
        long antes = hilo.getCurrentThreadAllocatedBytes();
        abre(200);
        long cada = (hilo.getCurrentThreadAllocatedBytes() - antes) / 200;
        System.out.println("cada archivo abierto, " + cada + " bytes del montón");
        // endregion
        for (var parte : ManagementFactory.getMemoryPoolMXBeans()) {
            long caben = parte.getUsage().getCommitted();
            if (parte.getName().contains("Eden")) {
                System.out.printf("en eden caben %d MiB, que son %d archivos%n", caben >> 20, caben / cada);
            }
        }
    }

    static void abre(int cuantos) throws IOException {
        for (int i = 0; i < cuantos; i++) new FileInputStream("saludo.txt").read();
    }
}
