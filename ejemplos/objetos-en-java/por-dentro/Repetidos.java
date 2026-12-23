import java.util.Arrays;

public class Repetidos {
    public static void main(String[] args) {
        // region: uso
        int[] hashes = new int[1_000_000];
        for (int i = 0; i < hashes.length; i++) {
            hashes[i] = System.identityHashCode(new Object());
        }
        System.out.println("distintos: " + Arrays.stream(hashes).distinct().count());
        System.out.println("negativos: " + Arrays.stream(hashes).filter(h -> h < 0).count());
        // endregion
    }
}
