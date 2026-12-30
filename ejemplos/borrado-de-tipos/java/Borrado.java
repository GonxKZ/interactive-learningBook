import java.util.ArrayList;
import java.util.List;

public class Borrado {
    static int primera(List<Integer> notas) {
        return notas.get(0);
    }

    public static void main(String[] args) {
        List<Integer> notas = new ArrayList<>(List.of(7, 9));
        List<String> nombres = new ArrayList<>(List.of("Ana"));
        System.out.println(notas.getClass() == nombres.getClass());
        System.out.println(primera(notas));
    }
}
