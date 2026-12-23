// region: caja
class Caja implements Comparable {
    private Comparable dato;

    Caja(Comparable dato) { this.dato = dato; }

    Comparable dame() { return dato; }

    public int compareTo(Caja otra) {
        return dato.compareTo(otra.dato);
    }

    public int compareTo(Object otra) {
        return compareTo((Caja) otra);
    }
}
// endregion
