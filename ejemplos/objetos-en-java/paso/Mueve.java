public class Mueve {
    // region: metodo
    static void mueve(Particula p) {
        p.x = p.x + 1;
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        Particula a = new Particula(10);
        mueve(a);
        System.out.println("a está en " + a.x);
        // endregion
    }
}
