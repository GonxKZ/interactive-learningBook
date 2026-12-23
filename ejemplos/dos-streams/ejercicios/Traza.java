import java.util.stream.*;

public class Traza {
    public static void main(String[] args) {
        // region: traza
        Stream.of("sol", "re", "la", "do")
            .peek(nota -> System.out.print("a:" + nota + " "))
            .filter(nota -> nota.length() == 2)
            .peek(nota -> System.out.print("b:" + nota + " "))
            .sorted()
            .peek(nota -> System.out.print("c:" + nota + " "))
            .limit(2)
            .forEach(nota -> System.out.print("[" + nota + "] "));
        // endregion
        System.out.println();
    }
}
