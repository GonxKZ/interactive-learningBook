public class Mira {
    // region: igual
    @SuppressWarnings("unchecked")
    static <T> T igual(T x) {
        return x instanceof Integer n ? (T) Integer.valueOf(n + 1) : x;
    }
    // endregion

    public static void main(String[] args) {
        System.out.println(igual("hola") + " " + igual(3));
    }
}
