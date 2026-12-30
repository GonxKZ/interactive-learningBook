import java.util.ArrayList;

class Pila<T> {
    ArrayList<T> datos = new ArrayList<>();
    void meter(T x) { datos.add(x); }
}

class Medio {
    public static void main(String[] args) {
        Pila<Integer> notas = new Pila<>();
        notas.meter(7.5);
        System.out.println(notas.datos.get(0));
    }
}
