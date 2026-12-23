import java.util.ArrayList;
import java.util.List;

class Mete {
    static void mete() {
        // region: uso
        List<? extends Number> v = new ArrayList<Integer>();
        Number n = v.get(0);
        v.add(1944);
        // endregion
    }
}
