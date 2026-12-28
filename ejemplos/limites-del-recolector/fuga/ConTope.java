import java.util.LinkedHashMap;
import java.util.Map;

class ConTope {
    // region: tope
    static final Map<String, byte[]> hechas = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, byte[]> masVieja) {
            return size() > 1000;
        }
    };
    // endregion

    public static void main(String[] args) {
        for (int i = 0; i < 100_000; i++) hechas.computeIfAbsent("/zapatos?visita=" + i, d -> new byte[10_000]);
        System.out.println("servidas 100000 páginas, y quedan guardadas " + hechas.size());
    }
}
