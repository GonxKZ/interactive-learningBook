public class Clases {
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

    // region: reparte
    static Forma[] mezcla(int cuadrados, int circulos, int rombos) {
        Forma[] formas = new Forma[1000];
        for (int i = 0; i < 1000; i++) {
            int sitio = i % (cuadrados + circulos + rombos);
            if (sitio < cuadrados) formas[i] = new Cuadrado(2);
            else if (sitio < cuadrados + circulos) formas[i] = new Circulo(1);
            else formas[i] = new Rombo(2, 3);
        }
        return formas;
    }
    // endregion

    public static void main(String[] args) {
        Forma[] formas = mezcla(Integer.parseInt(args[0]), Integer.parseInt(args[1]), Integer.parseInt(args[2]));
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += suma(formas);
        System.out.println(total);
    }
}
