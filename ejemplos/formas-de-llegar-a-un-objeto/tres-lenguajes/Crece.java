import java.util.ArrayList;

class Particula {
    int x;
    int v;

    Particula(int x, int v) {
        this.x = x;
        this.v = v;
    }
}

public class Crece {
    public static void main(String[] args) {
        // region: vigilar
        ArrayList<Particula> caja = new ArrayList<>(4);
        for (int i = 0; i < 4; i++) {
            caja.add(new Particula(10 * i, 3));
        }
        Particula vigilada = caja.get(2);
        caja.add(new Particula(40, 3));
        vigilada.v = 0;
        System.out.println("la partícula 2 va a " + caja.get(2).v);
        // endregion
    }
}
