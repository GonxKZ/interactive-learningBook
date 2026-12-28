import java.util.HashMap;
import java.util.List;
import java.util.stream.Stream;

public class Casilla {
    static long comparaciones;

    // region: claves
    record Suelta(String nombre) {
        public int hashCode() {
            return nombre.hashCode();
        }

        public boolean equals(Object otra) {
            comparaciones++;
            return otra instanceof Suelta(var suyo) && nombre.equals(suyo);
        }
    }

    record Ordenada(String nombre) implements Comparable<Ordenada> {
        public int hashCode() {
            return nombre.hashCode();
        }

        public boolean equals(Object otra) {
            comparaciones++;
            return otra instanceof Ordenada(var suyo) && nombre.equals(suyo);
        }

        public int compareTo(Ordenada otra) {
            comparaciones++;
            return nombre.compareTo(otra.nombre);
        }
    }
    // endregion

    static List<String> queChocan(int parejas) {
        Stream<String> textos = Stream.of("");
        for (int i = 0; i < parejas; i++) {
            textos = textos.flatMap(t -> Stream.of(t + "Aa", t + "BB"));
        }
        return textos.toList();
    }

    static long llenar(List<?> claves) {
        comparaciones = 0;
        var mapa = new HashMap<Object, Integer>();
        for (var clave : claves) {
            mapa.put(clave, mapa.size());
        }
        return comparaciones;
    }

    public static void main(String[] args) {
        // region: uso
        var nombres = queChocan(12);
        System.out.println(nombres.size() + " claves con el mismo hash");
        System.out.println("sin orden:  " + llenar(nombres.stream().map(Suelta::new).toList()));
        System.out.println("con orden:  " + llenar(nombres.stream().map(Ordenada::new).toList()));
        // endregion
    }
}
