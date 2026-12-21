class Particula {
    int x;
    int v;

    Particula(int x, int v) {
        this.x = x;
        this.v = v;
    }
}

public class Buscar {
    // region: buscar
    static Particula buscar(Particula[] caja, int x) {
        for (Particula p : caja) {
            if (p.x == x) {
                return p;
            }
        }
        return null;
    }
    // endregion

    public static void main(String[] args) {
        // region: usar
        Particula[] caja = { new Particula(0, 1), new Particula(3, -1), new Particula(7, 1) };
        for (int casilla : new int[] { 3, 5 }) {
            Particula p = buscar(caja, casilla);
            if (p != null) {
                System.out.println("en la casilla " + casilla + ": v = " + p.v);
            } else {
                System.out.println("la casilla " + casilla + " está vacía");
            }
        }
        // endregion
    }
}
