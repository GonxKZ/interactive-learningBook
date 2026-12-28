import java.util.stream.*;

public class Infinitos {
    public static void main(String[] args) {
        // region: potencias
        System.out.println(IntStream.iterate(1, n -> n * 2).limit(8).boxed().toList());
        // endregion
        // region: limite
        System.out.println(IntStream.iterate(1, n -> n + 1).limit(6).filter(n -> n % 2 == 0).boxed().toList());
        System.out.println(IntStream.iterate(1, n -> n + 1).filter(n -> n % 2 == 0).limit(6).boxed().toList());
        // endregion
    }
}
