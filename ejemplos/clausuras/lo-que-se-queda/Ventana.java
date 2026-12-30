import java.util.function.Supplier;

class Ventana {
    final byte[] imagen = new byte[10_000_000];
    final String titulo;

    Ventana(String titulo) {
        this.titulo = titulo;
    }

    // region: dos
    Supplier<String> conElCampo() {
        return () -> "cierra " + titulo;
    }

    Supplier<String> conUnaCopia() {
        String t = titulo;
        return () -> "cierra " + t;
    }
    // endregion
}
