import java.util.List;

public class Ultimo {
    // region: ultimo
    static <T> T ultimo(List<T> l) { return l.get(l.size() - 1); }
    // endregion

    public static void main(String[] args) {
        System.out.println(ultimo(List.of(1, 2, 3)) + " " + ultimo(List.of(1.5, 2.5)) + " " + ultimo(List.of("a", "b")));
    }
}
