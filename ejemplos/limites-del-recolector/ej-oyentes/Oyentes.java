import java.util.ArrayList;
import java.util.List;

class Oyentes {
    // region: tienda
    static class Tienda {
        private final List<Runnable> oyentes = new ArrayList<>();

        void alCambiarElPrecio(Runnable oyente) {
            oyentes.add(oyente);
        }

        void cambiaElPrecio() {
            oyentes.forEach(Runnable::run);
        }
    }

    static class Ventana {
        private final byte[] fondo = new byte[1_000_000];
        private int avisos;

        Ventana(Tienda tienda) {
            tienda.alCambiarElPrecio(this::repinta);
        }

        void repinta() {
            avisos++;
        }
    }
    // endregion

    // region: main
    public static void main(String[] args) {
        var tienda = new Tienda();
        int abiertas = 0;
        try {
            for (; abiertas < 1000; abiertas++) {
                new Ventana(tienda); // se abre, se mira y se cierra
                tienda.cambiaElPrecio();
            }
            System.out.println("abiertas y cerradas las 1000");
        } catch (OutOfMemoryError e) {
            System.out.println("abiertas y cerradas " + abiertas + ", y no hay sitio para otra");
        }
    }
    // endregion
}
