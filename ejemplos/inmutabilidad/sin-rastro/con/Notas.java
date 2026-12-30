import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

class Notas {
    public static void main(String[] args) {
        final var notas = new ArrayList<>(List.of(7, 4, 9, 5, 8));
        Collections.sort(notas);
        System.out.println(notas);
    }
}
