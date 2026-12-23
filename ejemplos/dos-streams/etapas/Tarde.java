import java.util.*;
import java.util.stream.*;

public class Tarde {
    public static void main(String[] args) {
        // region: tarde
        List<String> notas = new ArrayList<>(List.of("do", "re"));
        Stream<String> tuberia = notas.stream();
        notas.add("mi");
        System.out.println(tuberia.toList());
        // endregion
    }
}
