import java.lang.ref.WeakReference;

public class Sigue {
    static byte[] guardada;

    static byte[] nueva() {
        return new byte[1000];
    }

    // region: sigue
    static void sigue(String donde, WeakReference<byte[]> mirilla) {
        System.gc();
        System.out.println(donde + (mirilla.get() == null ? "se ha ido" : "sigue"));
    }
    // endregion

    // region: casos
    static void seUsaLuego() {
        byte[] foto = nueva();
        sigue("en una variable que se usa luego     ", new WeakReference<>(foto));
        foto[0] = 1;
    }

    static void seSuelta() {
        byte[] foto = nueva();
        WeakReference<byte[]> mirilla = new WeakReference<>(foto);
        foto = null;
        sigue("en ninguna parte                     ", mirilla);
    }

    static void enUnaEstatica() {
        guardada = nueva();
        sigue("en una static que no se usa más      ", new WeakReference<>(guardada));
    }

    static void noSeUsaMas() {
        byte[] foto = nueva();
        sigue("en una variable que no se usa más    ", new WeakReference<>(foto));
    }
    // endregion

    public static void main(String[] args) {
        seUsaLuego();
        seSuelta();
        enUnaEstatica();
        noSeUsaMas();
    }
}
