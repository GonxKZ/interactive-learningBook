import java.util.*;
import java.util.stream.*;

public class Dobles {
    public static void main(String[] args) {
        // region: dobles
        double[] masas = new Random(42).doubles(1_000_000).toArray();
        double seguida = Arrays.stream(masas).reduce(0, (a, b) -> a + b);
        double repartida = Arrays.stream(masas).parallel().reduce(0, (a, b) -> a + b);
        double otraVez = Arrays.stream(masas).parallel().reduce(0, (a, b) -> a + b);
        double suya = Arrays.stream(masas).parallel().sum();
        // endregion
        System.out.println("seguida    " + seguida);
        System.out.println("repartida  " + repartida);
        System.out.println("otra vez   " + otraVez);
        System.out.println("sum()      " + suya);
    }
}
