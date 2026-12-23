// region: clase
class Mejor<T extends Number & Comparable<T>> {
    private T mejor;

    void prueba(T otro) {
        if (mejor == null || otro.compareTo(mejor) > 0) mejor = otro;
    }

    T dame() { return mejor; }
}
// endregion
