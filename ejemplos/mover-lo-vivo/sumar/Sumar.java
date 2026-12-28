public class Sumar {
    record Punto(int x, int y) {}

    // region: nuevo
    static Punto nuevo(int x, int y) {
        return new Punto(x, y);
    }
    // endregion

    public static void main(String[] args) {
        long suma = 0;
        for (int i = 0; i < 100_000; i++) suma += nuevo(i, i).hashCode();
        System.out.println(suma);
    }
}
