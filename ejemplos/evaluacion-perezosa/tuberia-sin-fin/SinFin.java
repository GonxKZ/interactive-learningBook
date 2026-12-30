import java.util.stream.Stream;

class SinFin {
    static int miradas = 0;

    static boolean menorQueCuatro(int n) {
        miradas++;
        if (miradas > 1_000_000) throw new IllegalStateException("lleva un millón de números mirados y sigue");
        return n < 4;
    }

    // region: tres
    static Stream<Integer> naturales() {
        return Stream.iterate(1, n -> n + 1);
    }

    public static void main(String[] args) {
        System.out.println("limit(3): " + naturales().filter(SinFin::menorQueCuatro).limit(3).toList());
        System.out.println("takeWhile: " + naturales().takeWhile(SinFin::menorQueCuatro).toList());
        try {
            System.out.println("limit(4): " + naturales().filter(SinFin::menorQueCuatro).limit(4).toList());
        } catch (IllegalStateException e) {
            System.out.println("limit(4): " + e.getMessage());
        }
    }
    // endregion
}
