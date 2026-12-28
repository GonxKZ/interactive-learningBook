import java.util.ArrayList;
import java.util.List;

class Saca {
    static void saca() {
        // region: uso
        List<? super Integer> v = new ArrayList<Number>();
        v.add(1944);
        Object o = v.get(0);
        Integer n = v.get(0);
        // endregion
    }
}
