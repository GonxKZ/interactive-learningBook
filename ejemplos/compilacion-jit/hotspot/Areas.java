public class Areas {
    // region: formas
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
    // endregion

    // region: suma
    static double suma(Forma[] formas) {
        double total = 0;
        for (Forma forma : formas) total += forma.area();
        return total;
    }
    // endregion

    public static void main(String[] args) {
        // region: main
        Forma[] formas = new Forma[1000];
        for (int i = 0; i < 1000; i++) formas[i] = new Cuadrado(2);
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += suma(formas);
        System.out.println(total);

        formas[500] = new Circulo(1);
        for (int vez = 0; vez < 20_000; vez++) total += suma(formas);
        System.out.println(total);
        // endregion
    }
}
