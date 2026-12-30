class Caja<T extends Comparable<T>> implements Comparable<Caja<T>> {
    private T dato;

    Caja(T dato) { this.dato = dato; }

    T dame() { return dato; }

    public int compareTo(Caja<T> otra) {
        return dato.compareTo(otra.dato);
    }

    static int resta(Caja<Integer> una, Caja<Integer> otra) {
        return una.dame() - otra.dame();
    }
}
