class Particula {
    int x;
    int v;

    Particula(int x, int v) {
        this.x = x;
        this.v = v;
    }

    void mover() {
        x = x + v;
    }
}

public class Principal {
    public static void main(String[] args) {
        Particula p = new Particula(0, 3);
        for (int paso = 1; paso <= 3; paso++) {
            p.mover();
            System.out.println("paso " + paso + ": x = " + p.x);
        }
    }
}
