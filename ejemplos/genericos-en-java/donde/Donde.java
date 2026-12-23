import java.util.ArrayList;
import java.util.List;

public class Donde {
    static void prueba(String linea, Runnable accion) {
        try {
            accion.run();
            System.out.println("pasa   " + linea);
        } catch (ClassCastException e) {
            System.out.println("falla  " + linea);
        }
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    static List<String> conUnAño() {
        List lista = new ArrayList();
        lista.add(1944);
        return lista;
    }

    static void imprime(Object o) {}

    static void imprime(String s) {}

    public static void main(String[] args) {
        List<String> t = conUnAño();
        prueba("String s = t.get(0);", () -> { String s = t.get(0); });
        prueba("Object o = t.get(0);", () -> { Object o = t.get(0); });
        prueba("t.get(0);", () -> { t.get(0); });
        prueba("t.get(0).hashCode();", () -> { t.get(0).hashCode(); });
        prueba("t.get(0) == null", () -> { boolean b = t.get(0) == null; });
        prueba("\"a\" + t.get(0)", () -> { String s = "a" + t.get(0); });
        prueba("imprime(t.get(0));", () -> { imprime(t.get(0)); });
        prueba("t.toString();", () -> { t.toString(); });
        prueba("t.contains(\"ENIAC\");", () -> { t.contains("ENIAC"); });
        prueba("for (Object o : t) {}", () -> { for (Object o : t) {} });
        prueba("for (String s : t) {}", () -> { for (String s : t) {} });
    }
}
