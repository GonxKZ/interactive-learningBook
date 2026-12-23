import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Chocan {
    // region: fabrica
    /** Todos los textos de n parejas, cada una «Aa» o «BB». */
    static List<String> fabrica(int n) {
        List<String> textos = List.of("");
        for (int i = 0; i < n; i++) {
            List<String> largos = new ArrayList<>();
            for (String t : textos) {
                largos.add(t + "Aa");
                largos.add(t + "BB");
            }
            textos = largos;
        }
        return textos;
    }
    // endregion

    public static void main(String[] args) {
        List<String> textos = fabrica(10);
        Set<Integer> hashes = new HashSet<>();
        for (String t : textos) {
            hashes.add(t.hashCode());
        }
        System.out.println(new HashSet<>(textos).size() + " textos distintos, " + hashes.size() + " hash");
        System.out.println(textos.get(0) + " y " + textos.get(textos.size() - 1));
    }
}
