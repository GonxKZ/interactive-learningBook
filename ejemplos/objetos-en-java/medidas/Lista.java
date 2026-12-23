public class Lista {
    static class Nodo {
        Object valor;
        Nodo siguiente;
    }

    public static void main(String[] args) {
        // region: uso
        long bytes = Medida.bytes(() -> {
            Nodo primero = null;
            for (int i = 0; i < 1_000_000; i++) {
                Nodo nuevo = new Nodo();
                nuevo.siguiente = primero;
                primero = nuevo;
            }
            return primero;
        });
        System.out.println(bytes + " bytes");
        // endregion
    }
}
