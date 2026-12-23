import java.util.ArrayList;
import java.util.List;

public class Copia {
    public static void main(String[] args) {
        List<Integer> original = new ArrayList<>(List.of(1, 2, 3));
        var copia = List.copyOf(original);
        var copiaDeLaCopia = List.copyOf(copia);
        System.out.println("la copia es otra lista: " + (copia != original));
        System.out.println("la copia de la copia es la misma: " + (copiaDeLaCopia == copia));
    }
}
