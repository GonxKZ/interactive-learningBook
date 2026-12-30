public class Jerarquia {
    // region: clases
    static class Tarifa {
        double precio(double horas) {
            return 2 * horas;
        }
    }

    static class DeNoche extends Tarifa {
        double precio(double horas) {
            return horas;
        }
    }
    // endregion

    static class Aparte {
        static Object nueva() {
            return new DeNoche();
        }
    }

    // region: cobra
    static double cobra(Tarifa tarifa, double[] horas) {
        double total = 0;
        for (double cada : horas) total += tarifa.precio(cada);
        return total;
    }
    // endregion

    public static void main(String[] args) {
        // region: main
        double[] horas = new double[1000];
        Tarifa tarifa = new Tarifa();
        double total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += cobra(tarifa, horas);

        System.out.println("se carga otra clase");
        Object otra = Aparte.nueva();
        System.out.println("hay un " + otra.getClass().getSimpleName() + ", y nadie cobra con él");
        // endregion
    }
}
