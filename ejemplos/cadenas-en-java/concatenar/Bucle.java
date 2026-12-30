public class Bucle {
    // region: mas
    static String conMas(int n) {
        String s = "";
        for (int i = 0; i < n; i++) {
            s += "x";
        }
        return s;
    }
    // endregion

    // region: builder
    static String conBuilder(int n) {
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < n; i++) {
            s.append("x");
        }
        return s.toString();
    }
    // endregion

    public static void main(String[] args) {
        System.out.printf("%7s %12s %14s%n", "letras", "con +=", "StringBuilder");
        for (int n : new int[] { 100, 1000, 10_000 }) {
            System.out.printf("%7d %12d %14d%n", n,
                    Medida.bytes(() -> conMas(n)), Medida.bytes(() -> conBuilder(n)));
        }
    }
}
