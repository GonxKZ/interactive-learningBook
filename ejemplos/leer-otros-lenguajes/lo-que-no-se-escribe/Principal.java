class Particula {
    int x;
    int v;

    Particula(int x, int v) {
        super();
        this.x = x;
        this.v = v;
    }

    void mover() {
        this.x = this.x + this.v;
    }
}

public class Principal {
    public static void main(String[] args) {
        Particula p = new Particula(0, 3);
        for (int paso = 1; paso <= 3; paso++) {
            p.mover();
            System.out.println("paso " + String.valueOf(paso) + ": x = " + String.valueOf(p.x));
        }
    }
}
