import java.util.List;

class Detalles {
    int[] datos = new int[9];
    int suma, resta;
    static int cuenta;

    enum Pares {
        NADA { int a = 2; Runnable r = () -> cuenta += a; int peso() { return a; } },
        ALGO { int peso() { return 3; } };
        int peso() { return 0; }
    }

    void prueba(List<Integer> notas, Detalles otra) {
        int x = 1, y = 2;
        notas.forEach(e -> otra.datos[e] = e);
        notas.forEach(e -> otra.datos[e] += e);
        otra.suma = x; otra.resta = notas.get(0) + y;
    }
}
