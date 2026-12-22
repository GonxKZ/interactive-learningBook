import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

/**
 * Ejecuta historias al azar y dice, en cada recolección, qué objetos han desaparecido.
 *
 * Cada objeto se vigila con una referencia débil, que la máquina virtual pone a null cuando lo recoge. Con
 * el argumento «completa», cada R llama a System.gc(). Con «joven», crea basura hasta que la propia
 * máquina virtual hace una recolección joven.
 */
public class Contraste {
    static final class Nodo {
        Nodo izq;
        Nodo der;
    }

    static final Nodo[] raices = new Nodo[3];
    static final List<WeakReference<Nodo>> vigilados = new ArrayList<>();
    static byte[] relleno;

    static Nodo buscar(int numero) {
        return numero == 0 ? null : vigilados.get(numero - 1).get();
    }

    static void ejecutar(String[] partes) {
        switch (partes[0]) {
            case "C" -> {
                Nodo nuevo = new Nodo();
                raices[Integer.parseInt(partes[1])] = nuevo;
                vigilados.add(new WeakReference<>(nuevo));
            }
            case "E" -> {
                Nodo objeto = buscar(Integer.parseInt(partes[1]));
                Nodo hacia = buscar(Integer.parseInt(partes[3]));
                if (partes[2].equals("0")) objeto.izq = hacia;
                else objeto.der = hacia;
            }
            case "A" -> raices[Integer.parseInt(partes[1])] = buscar(Integer.parseInt(partes[2]));
            default -> throw new IllegalArgumentException(partes[0]);
        }
    }

    /**
     * Cambia cada referencia débil por una recién hecha. Una referencia débil que pasa a la generación vieja
     * sujeta a su objeto como una fuerte durante las recolecciones jóvenes, y estropearía lo que se mide.
     */
    static void renovarVigilancia() {
        for (int lugar = 0; lugar < vigilados.size(); lugar++) {
            vigilados.set(lugar, new WeakReference<>(vigilados.get(lugar).get()));
        }
    }

    static GarbageCollectorMXBean recolectorJoven() {
        for (GarbageCollectorMXBean uno : ManagementFactory.getGarbageCollectorMXBeans()) {
            if (uno.getName().equals("Copy")) return uno;
        }
        throw new IllegalStateException("Hace falta -XX:+UseSerialGC");
    }

    static void recolectarLoJoven(GarbageCollectorMXBean joven) {
        long antes = joven.getCollectionCount();
        while (joven.getCollectionCount() == antes) relleno = new byte[1 << 16];
        relleno = null;
    }

    public static void main(String[] argumentos) throws Exception {
        boolean completa = argumentos[0].equals("completa");
        GarbageCollectorMXBean joven = recolectorJoven();
        BufferedReader entrada = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder salida = new StringBuilder();
        for (String linea = entrada.readLine(); linea != null; linea = entrada.readLine()) {
            java.util.Arrays.fill(raices, null);
            vigilados.clear();
            boolean[] contados = new boolean[64];
            for (String instruccion : linea.split(" ")) {
                if (!instruccion.equals("R")) {
                    ejecutar(instruccion.split(","));
                    continue;
                }
                if (completa) System.gc();
                else recolectarLoJoven(joven);
                for (int lugar = 0; lugar < vigilados.size(); lugar++) {
                    if (contados[lugar] || vigilados.get(lugar).get() != null) continue;
                    contados[lugar] = true;
                    salida.append((char) (lugar < 26 ? 'a' + lugar : 'A' + lugar - 26));
                }
                salida.append('.');
                renovarVigilancia();
            }
            salida.append('\n');
        }
        System.out.print(salida);
    }
}
