import java.util.ArrayList;
import java.util.List;

class Listas {
    static double suma(List<? extends Number> numeros) {
        double total = 0;
        for (Number n : numeros) total += n.doubleValue();
        return total;
    }

    static void llenar(List<? super Integer> destino) {
        destino.add(7);
    }

    public static void main(String[] args) {
        List<Integer> enteros = new ArrayList<>(List.of(1, 2));
        llenar(enteros);
        System.out.println(suma(enteros));
    }
}
