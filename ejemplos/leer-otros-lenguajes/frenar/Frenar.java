class Particula {
    int x = 0;
    int v = 3;
}

public class Frenar {
    // region: frenar
    static void frenar(Particula p) {
        p.v = p.v - 1;
    }

    public static void main(String[] args) {
        Particula p = new Particula();
        frenar(p);
    // endregion
        System.out.println("x = " + p.x + ", v = " + p.v);
    }
}
