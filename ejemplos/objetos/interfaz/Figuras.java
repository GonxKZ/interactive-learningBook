// region: interfaz
interface Figura {
    double area();
    String nombre();
}
// endregion

// region: metodos
record Cuadrado(double lado) implements Figura {
    public double area() { return lado * lado; }
    public String nombre() { return "cuadrado"; }
}
// endregion

public class Figuras {
    // region: usa
    static void cuenta(Figura f) {
        System.out.println(f.nombre() + " de " + f.area());
    }
    // endregion

    public static void main(String[] args) {
        cuenta(new Cuadrado(3));
    }
}
