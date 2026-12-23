import java.util.ArrayList;
import java.util.List;

class ConBaja {
    // region: baja
    static class Tienda {
        private final List<Runnable> oyentes = new ArrayList<>();

        /** Devuelve lo que hay que cerrar para dejar de escuchar. */
        AutoCloseable alCambiarElPrecio(Runnable oyente) {
            oyentes.add(oyente);
            return () -> oyentes.remove(oyente);
        }

        void cambiaElPrecio() {
            oyentes.forEach(Runnable::run);
        }
    }

    static class Ventana implements AutoCloseable {
        private final byte[] fondo = new byte[1_000_000];
        private final AutoCloseable escucha;
        private int avisos;

        Ventana(Tienda tienda) {
            escucha = tienda.alCambiarElPrecio(this::repinta);
        }

        void repinta() {
            avisos++;
        }

        @Override
        public void close() throws Exception {
            escucha.close();
        }
    }
    // endregion

    public static void main(String[] args) throws Exception {
        var tienda = new Tienda();
        for (int i = 0; i < 1000; i++) {
            try (var ventana = new Ventana(tienda)) {
                tienda.cambiaElPrecio();
            }
        }
        System.out.println("abiertas y cerradas las 1000, y quedan " + tienda.oyentes.size() + " oyentes");
    }
}
