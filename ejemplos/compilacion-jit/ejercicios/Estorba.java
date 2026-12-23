public class Estorba {
    interface Forma {
        double area();
    }

    record Cuadrado(double lado) implements Forma {
        public double area() {
            return lado * lado;
        }
    }

    record Circulo(double radio) implements Forma {
        public double area() {
            return Math.PI * radio * radio;
        }
    }

    record Rombo(double alto, double ancho) implements Forma {
        public double area() {
            return alto * ancho / 2;
        }
    }

    static double suma(Forma[] formas) {
        double total = 0;
        for (Forma forma : formas) total += forma.area();
        return total;
    }

    static double medio;

    // region: mide
    static void mide(String nombre, Forma forma) {
        Forma[] formas = new Forma[1000];
        java.util.Arrays.fill(formas, forma);
        for (int vez = 0; vez < 20_000; vez++) medio += suma(formas);
        long antes = System.nanoTime();
        for (int vez = 0; vez < 20_000; vez++) medio += suma(formas);
        System.out.println(nombre + (System.nanoTime() - antes) / 20_000 + " nanosegundos");
    }
    // endregion

    public static void main(String[] args) {
        // region: main
        mide("cuadrados  ", new Cuadrado(2));
        mide("círculos   ", new Circulo(1));
        mide("rombos     ", new Rombo(2, 3));
        // endregion
    }
}
