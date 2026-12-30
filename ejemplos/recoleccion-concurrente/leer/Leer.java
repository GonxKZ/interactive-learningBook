class Leer {
    // region: anillo
    static class Nodo {
        Nodo siguiente;
    }

    static Nodo anillo(int cuantos) {
        var primero = new Nodo();
        var ultimo = primero;
        for (int i = 1; i < cuantos; i++) {
            ultimo.siguiente = new Nodo();
            ultimo = ultimo.siguiente;
        }
        ultimo.siguiente = primero;
        return primero;
    }

    static Nodo sigue(Nodo n, int pasos) {
        for (int i = 0; i < pasos; i++) n = n.siguiente;
        return n;
    }
    // endregion

    public static void main(String[] args) {
        var n = anillo(500);
        System.gc();
        double menos = Double.MAX_VALUE;
        for (int vez = 0; vez < 40; vez++) {
            long antes = System.nanoTime();
            n = sigue(n, 20_000_000);
            menos = Math.min(menos, (System.nanoTime() - antes) / 20e6);
        }
        System.out.printf(java.util.Locale.ROOT, "%-11s%.2f ns por lectura%s%n", args[0], menos, n == null ? "!" : "");
    }
}
