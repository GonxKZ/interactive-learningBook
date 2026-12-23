import com.sun.management.OperatingSystemMXBean;
import java.lang.management.ManagementFactory;

public class Dias {
    // region: bucle
    static long dias(int n) {
        long s = 0;
        for (int i = 0; i < n; i++) s += i % 7;
        return s;
    }
    // endregion

    public static void main(String[] args) {
        var sistema = (OperatingSystemMXBean) ManagementFactory.getOperatingSystemMXBean();
        long antes = sistema.getProcessCpuTime();
        long s = dias(Integer.parseInt(args[0]));
        System.out.println((sistema.getProcessCpuTime() - antes) / 1000 + " " + s);
    }
}
