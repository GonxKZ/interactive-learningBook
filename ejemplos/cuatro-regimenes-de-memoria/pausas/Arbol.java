// region: arbol
class Arbol {
    record Nodo(Nodo izq, Nodo der) {
        long cuenta() {
            return izq == null ? 1 : 1 + izq.cuenta() + der.cuenta();
        }
    }

    static Nodo crea(int altura) {
        return altura == 0 ? new Nodo(null, null) : new Nodo(crea(altura - 1), crea(altura - 1));
    }
    // endregion

    // region: programa
    public static void main(String[] args) {
        int altura = args.length > 0 ? Integer.parseInt(args[0]) : 18;
        var largo = crea(altura);
        long nodos = 0;
        for (int a = 4; a <= altura; a += 2) {
            for (long i = 0; i < 1L << (altura - a + 4); i++) {
                nodos += crea(a).cuenta();
            }
        }
        System.out.println((nodos + largo.cuenta()) + " nodos");
    }
    // endregion
}
