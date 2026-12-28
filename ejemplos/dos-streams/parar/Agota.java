import java.util.stream.*;

public class Agota {
    public static void main(String[] args) {
        // region: agota
        System.out.println(IntStream.iterate(1, n -> n + 1).sorted().findFirst());
        // endregion
    }
}
