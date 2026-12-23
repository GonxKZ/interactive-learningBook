final class Energia {
    int suma = 0;

    void mira(int v) { if (v > 0) suma += v * v; }
}

class EnergiaConMasa extends Energia {}
