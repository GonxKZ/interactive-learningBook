public class Intercambia {
    static void intercambia(Particula p, Particula q) {
        Particula hueco = p;
        p = q;
        q = hueco;
    }

    public static void main(String[] args) {
        Particula a = new Particula(10);
        Particula b = new Particula(20);
        intercambia(a, b);
        System.out.println("a está en " + a.x);
        System.out.println("b está en " + b.x);
    }
}
