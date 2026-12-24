import java.util.*;
import java.util.stream.*;

public class Partir {
    // region: parte
    static void parte(String nombre, Spliterator<?> resto) {
        System.out.print(nombre + " " + resto.estimateSize());
        for (int vez = 0; vez < 3; vez++) {
            Spliterator<?> trozo = resto.trySplit();
            System.out.print(" | " + trozo.estimateSize() + " y " + resto.estimateSize());
        }
        System.out.println();
    }
    // endregion

    public static void main(String[] args) {
        List<Integer> diezMil = IntStream.range(0, 10_000).boxed().toList();
        // region: listas
        parte("ArrayList ", new ArrayList<>(diezMil).spliterator());
        parte("LinkedList", new LinkedList<>(diezMil).spliterator());
        // endregion
    }
}
