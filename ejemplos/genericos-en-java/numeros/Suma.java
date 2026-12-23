import java.util.List;

class Suma {
    // region: sumas
    static int suma(int[] v) {
        int total = 0;
        for (int i = 0; i < v.length; i++) total += v[i];
        return total;
    }

    static int suma(List<Integer> v) {
        int total = 0;
        for (int i = 0; i < v.size(); i++) total += v.get(i);
        return total;
    }
    // endregion
}
