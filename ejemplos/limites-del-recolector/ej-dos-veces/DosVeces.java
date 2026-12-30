import java.lang.ref.WeakReference;
import java.util.function.Function;

class DosVeces {
    record Foto(String nombre) {}

    // region: dos
    static String dosVeces(WeakReference<Foto> foto) {
        if (foto.get() == null) return "no está";
        System.gc(); // aquí puede tocar una recogida cualquiera
        return foto.get().nombre();
    }
    // endregion

    // region: una
    static String unaVez(WeakReference<Foto> foto) {
        Foto prestada = foto.get();
        if (prestada == null) return "no está";
        System.gc();
        return prestada.nombre();
    }
    // endregion

    static void prueba(String como, Function<WeakReference<Foto>, String> mira) {
        try {
            System.out.println(como + ": " + mira.apply(new WeakReference<>(new Foto("cala.jpg"))));
        } catch (NullPointerException e) {
            System.out.println(como + ": " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        prueba("preguntando dos veces", DosVeces::dosVeces);
        prueba("preguntando una", DosVeces::unaVez);
    }
}
