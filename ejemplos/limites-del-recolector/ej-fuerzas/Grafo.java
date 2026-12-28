import java.lang.ref.Reference;
import java.lang.ref.SoftReference;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;

class Grafo {
    static final Map<String, WeakReference<Nodo>> todos = new LinkedHashMap<>();

    static class Nodo {
        Nodo uno, otro;
        Reference<Nodo> flojo;
    }

    static Nodo nuevo(String nombre) {
        var nodo = new Nodo();
        todos.put(nombre, new WeakReference<>(nodo));
        return nodo;
    }

    // region: grafo
    static Nodo fuerte;
    static Reference<Nodo> debil;

    static void monta() {
        Nodo a = nuevo("A"), b = nuevo("B"), c = nuevo("C"), d = nuevo("D"), e = nuevo("E");
        fuerte = a;
        debil = new WeakReference<>(b);
        a.flojo = new SoftReference<>(c);
        c.uno = d;
        b.uno = d;
        b.otro = e;
    }
    // endregion

    static void quedan(String cuando) {
        var estan = new ArrayList<String>();
        todos.forEach((nombre, r) -> {
            if (r.get() != null) estan.add(nombre);
        });
        System.out.println(cuando + ": " + String.join(", ", estan));
    }

    static void llena() {
        var todo = new ArrayList<byte[]>();
        try {
            while (true) todo.add(new byte[1 << 20]);
        } catch (OutOfMemoryError e) {
            todo.clear();
        }
    }

    public static void main(String[] args) {
        monta();
        System.gc();
        quedan("con memoria de sobra");
        llena();
        quedan("con la memoria llena");
    }
}
