import java.util.*;

public class Interfiere {
    public static void main(String[] args) {
        // region: interfiere
        List<String> notas = new ArrayList<>(List.of("do", "re", "mi"));
        notas.stream().forEach(nota -> {
            if (nota.equals("re")) notas.add("re sostenido");
            System.out.println(nota);
        });
        // endregion
    }
}
