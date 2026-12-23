import java.util.List;
import java.util.function.IntSupplier;

class Rincones {
    static int cuenta;
    int suma;

    enum Color {
        ROJO(1), VERDE(2) { int peso() { return 3; } }, AZUL { int peso() { return 4; } };
        private final int cuanto;
        Color() { this(0); }
        Color(int cuanto) { this.cuanto = cuanto; }
        int peso() { return cuanto; }
    }

    void apuntar(List<Integer> notas, int[] v) {
        notas.forEach(e -> cuenta += e);
        notas.forEach(e -> suma += e);
        notas.forEach(e -> v[0] += e);
        notas.forEach(e -> v[1] = e);
        IntSupplier s = () -> suma += 2;
        s.getAsInt();
    }

    static int vueltas(int n) {
        byte b = 0;
        b++;
        for (int i = 0, j = n; i < j; i++) b += 1;
        for (;;) try { return b / n; } catch (ArithmeticException e) { n++; } finally { cuenta--; }
    }
}
