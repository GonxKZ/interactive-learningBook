import java.util.stream.*;

public class Desborda {
    public static void main(String[] args) {
        // region: desborda
        System.out.println(IntStream.iterate(1, n -> n + 1).filter(n -> n < 4).limit(5).boxed().toList());
        // endregion
        // region: mientras
        System.out.println(IntStream.iterate(1, n -> n + 1).takeWhile(n -> n < 4).limit(5).boxed().toList());
        // endregion
    }
}
