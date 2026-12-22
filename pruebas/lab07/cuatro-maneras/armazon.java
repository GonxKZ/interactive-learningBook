// Lo que rodea a los programas de Java. El generador sustituye CLASE, IZQ, DER, TOTAL y PROGRAMAS.
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

public class CLASE {
    static final StringBuilder salida = new StringBuilder();
    /** Miran sin sujetar: una referencia débil pasa a `null` cuando el recolector se lleva el objeto. */
    static List<WeakReference<Nodo>> vigilados = new ArrayList<>();
    static List<String> nombres = new ArrayList<>();

    static class Nodo {
        final String nombre;
        IZQ izq;
        DER der;

        Nodo(String nombre) {
            this.nombre = nombre;
            vigilados.add(new WeakReference<>(this));
            nombres.add(nombre);
        }
    }

    static void usar(Nodo nodo) {
        if (nodo != null) salida.append("=").append(nodo.nombre);
    }

    static void usar(WeakReference<Nodo> debil) {
        if (debil != null) usar(debil.get());
    }

    static void paso() {
        for (int uno = 0; uno < nombres.size(); uno++) {
            if (nombres.get(uno) == null || vigilados.get(uno).get() != null) continue;
            salida.append("~").append(nombres.get(uno));
            nombres.set(uno, null);
        }
        salida.append("|");
    }

    PROGRAMAS

    static void ejecutar(Runnable programa) {
        vigilados = new ArrayList<>();
        nombres = new ArrayList<>();
        salida.append("\n@");
        try {
            programa.run();
            paso();
            salida.append("\n$");
            for (String nombre : nombres) if (nombre != null) salida.append(" ").append(nombre);
        } catch (NullPointerException fallo) {
            salida.append("\n!n");
        }
    }

    public static void main(String[] argumentos) {
        TODOS
        System.out.println(salida);
    }
}
