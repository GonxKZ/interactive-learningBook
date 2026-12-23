class Maximo {
    static <T extends Comparable<T>> T maximo(T a, T b) {
        return a.compareTo(b) < 0 ? b : a;
    }

    static int enteros() { return maximo(3, 7); }
    static String textos() { return maximo("Ana", "Zoe"); }
}
