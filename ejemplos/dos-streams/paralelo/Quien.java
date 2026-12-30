import java.util.stream.*;

public class Quien {
    public static void main(String[] args) {
        // region: quien
        IntStream.range(0, 8).parallel().forEach(n -> {
            String hilo = Thread.currentThread().getName();
            System.out.println(n + " en " + hilo);
        });
        // endregion
    }
}
