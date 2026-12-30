public class Mapas {
    record Punto(int x) {}

    static void para() {}

    // region: medio
    static int medio(Punto uno, int cuanto, Punto otro) {
        para();
        return uno.x() + otro.x() + cuanto;
    }
    // endregion

    public static void main(String[] args) {
        long suma = 0;
        for (int i = 0; i < 50_000; i++) suma += medio(new Punto(i), 3, new Punto(-i));
        System.out.println(suma);
    }
}
