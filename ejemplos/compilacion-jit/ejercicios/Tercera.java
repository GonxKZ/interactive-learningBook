public class Tercera {
    // region: clases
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
    // endregion

    static double suma(Forma[] formas) {
        double total = 0;
        for (Forma forma : formas) total += forma.area();
        return total;
    }

    public static void main(String[] args) {
        // region: main
        Forma[] formas = new Forma[1000];
        for (int i = 0; i < 1000; i++) formas[i] = i % 2 == 0 ? new Cuadrado(2) : new Circulo(1);
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += suma(formas);

        System.out.println("llega un rombo");
        formas[500] = new Rombo(2, 3);
        for (int vez = 0; vez < 20_000; vez++) total += suma(formas);
        // endregion
        System.out.println(total);
    }
}
