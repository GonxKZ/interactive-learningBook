import java.util.ArrayList;
import java.util.List;

public class Cajas {
    static final int N = 1_000_000;

    // region: listas
    static Object enArray() {
        int[] v = new int[N];
        for (int i = 0; i < N; i++) {
            v[i] = i;
        }
        return v;
    }

    static Object enLista() {
        List<Integer> v = new ArrayList<>(N);
        for (int i = 0; i < N; i++) {
            v.add(i);
        }
        return v;
    }
    // endregion

    public static void main(String[] args) {
        System.out.println("int[]:              " + Medida.bytes(Cajas::enArray));
        System.out.println("ArrayList<Integer>: " + Medida.bytes(Cajas::enLista));
    }
}
