import java.util.ArrayList;
class Pila<T> {
    ArrayList<T> datos = new ArrayList<>();
    void meter(T x) { datos.add(x); }
    T ultimo() { return datos.get(datos.size() - 1); }
}
class Colar {
    public static void main(String[] args) {
        Pila<NUMERO> p = new Pila<>();
        p.meter(UNO);
        p.meter("nueve");
        System.out.println(p.ultimo() + 1);
    }
}
