import java.lang.management.*;

public class Zonas {
    public static void main(String[] args) {
        // region: zonas
        for (MemoryPoolMXBean zona : ManagementFactory.getMemoryPoolMXBeans()) {
            System.out.printf("%-34s %s%n", zona.getName(), zona.getType());
        }
        // endregion
    }
}
