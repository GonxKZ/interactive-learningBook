import java.lang.ref.WeakReference;
import java.util.function.Supplier;

class Prueba {
    record Resto(WeakReference<Ventana> pista, Supplier<String> orden) {}

    static Resto abre(boolean copia) {
        var v = new Ventana("editor");
        return new Resto(new WeakReference<>(v), copia ? v.conUnaCopia() : v.conElCampo());
    }

    static void mira(String nombre, Resto r) {
        System.gc();
        String estado = r.pista().get() == null ? "ya no está" : "sigue en memoria";
        System.out.println(nombre + ": «" + r.orden().get() + "», y la ventana " + estado);
    }

    public static void main(String[] args) {
        mira("con el campo", abre(false));
        mira("con una copia", abre(true));
    }
}
