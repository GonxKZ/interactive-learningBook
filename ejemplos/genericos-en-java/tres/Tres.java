public class Tres {
    // region: caja
    static class Caja<T> {
        T dato;

        Caja(T dato) { this.dato = dato; }

        T dame() { return dato; }
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        Caja<Integer> fecha = new Caja<>(1945);
        Caja<Double> kilos = new Caja<>(27000.0);
        Caja<String> nombre = new Caja<>("ENIAC");
        System.out.println(fecha.dame() + " " + kilos.dame());
        System.out.println(nombre.dame());
        Object una = fecha, otra = kilos;
        boolean misma = una.getClass() == otra.getClass();
        System.out.println(misma ? "la misma clase" : "clases distintas");
        // endregion
    }
}
