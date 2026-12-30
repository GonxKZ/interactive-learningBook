import java.util.*;

public class Marcos {
    // region: ensena
    static void ensena() {
        StackWalker.getInstance().forEach(marco -> {
            String clase = marco.getClassName().replaceFirst(".*[.]", "");
            System.out.println("  " + clase + "." + marco.getMethodName());
        });
    }
    // endregion

    public static void main(String[] args) {
        List<Integer> notas = new ArrayList<>(List.of(3, 1, 2));
        if (args.length == 0) {
            // region: para-cada
            notas.stream()
                 .filter(n -> n > 2)
                 .map(n -> { ensena(); return n * 10; })
                 .forEach(n -> System.out.println(n));
            // endregion
        } else {
            // region: primero
            notas.stream()
                 .filter(n -> n > 2)
                 .map(n -> { ensena(); return n * 10; })
                 .findFirst();
            // endregion
        }
    }
}
