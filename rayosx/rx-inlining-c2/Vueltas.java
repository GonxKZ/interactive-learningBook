public class Vueltas {
    record Vec(double x, double y) {
        Vec mas(Vec otro) {
            return new Vec(x + otro.x, y + otro.y);
        }
    }

    static double suma(int cuantas) {
        double total = 0;
        for (int i = 0; i < cuantas; i++) {
            Vec los2 = new Vec(i, 1).mas(new Vec(1, i));
            total += los2.x * los2.y;
        }
        return total;
    }
}
