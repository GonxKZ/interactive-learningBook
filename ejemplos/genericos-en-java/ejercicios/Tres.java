import java.util.Arrays;

public class Tres {
    public static void main(String[] args) {
        // region: uso
        int[] años = {1944, 1945, 1949};
        String[] nombres = {"Colossus", "ENIAC", "EDSAC"};
        System.out.println(Arrays.asList(nombres).size());
        System.out.println(Arrays.asList(años).size());
        // endregion
        // region: arreglo
        System.out.println(Arrays.stream(años).boxed().toList());
        // endregion
    }
}
