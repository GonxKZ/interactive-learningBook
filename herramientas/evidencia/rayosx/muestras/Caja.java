import java.util.function.IntSupplier;

class Caja {
    static final int TOPE = 10;
    private int cuantas = 1;

    int mete(int[] v, Integer extra) {
        int s = v[0];
        for (int i = 1; i < v.length && s < TOPE; i++) {
            if (v[i] < 0) continue;
            s += v[i] * 2;
        }
        cuantas += extra;
        v[s--]++;
        return s != 0 ? s : -cuantas;
    }

    IntSupplier cuenta(long mas) {
        System.out.printf("%d%n", mas + 1);
        String texto = "hay " + cuantas;
        switch (cuantas) { case 1 -> cuantas = 2; default -> { } }
        for (char c : texto.toCharArray()) cuantas += c;
        return () -> texto.length() + cuantas;
    }

    Object vacia() {
        return new Object() { int y = cuantas; };
    }
}
