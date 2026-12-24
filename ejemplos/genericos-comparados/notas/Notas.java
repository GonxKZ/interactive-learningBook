import java.util.ArrayList;

class Pila<T> {
    ArrayList<T> datos = new ArrayList<>();
    void meter(T x) { datos.add(x); }
}

class Notas {
    static <T extends Comparable<T>> T maximo(Pila<T> p) {
        T m = p.datos.get(0);
        for (T x : p.datos)
            if (x.compareTo(m) > 0) m = x;
        return m;
    }

    public static void main(String[] args) {
        Pila<Integer> notas = new Pila<>();
        notas.meter("nueve");
        notas.meter(7);
        notas.meter(10);
        System.out.println(maximo(notas));
    }
}
