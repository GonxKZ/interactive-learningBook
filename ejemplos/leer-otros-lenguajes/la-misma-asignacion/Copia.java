class Particula {
    int x = 0;
    int v = 3;
}

public class Copia {
    public static void main(String[] args) {
        // region: copia
        Particula p = new Particula();
        Particula otra = p;
        otra.x = 100;
        System.out.println("p.x = " + p.x + ", otra.x = " + otra.x);
        // endregion
    }
}
