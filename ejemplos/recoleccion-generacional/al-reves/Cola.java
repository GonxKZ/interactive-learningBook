import java.util.ArrayDeque;

public class Cola {
    public static void main(String[] args) {
        int caben = Integer.parseInt(args[0]);
        // region: cola
        ArrayDeque<byte[]> cola = new ArrayDeque<>(caben + 1);
        for (int i = 0; i < 3_000_000; i++) {
            cola.add(new byte[48]);
            if (cola.size() > caben) cola.remove();
        }
        // endregion
        System.out.println("quedan " + cola.size());
    }
}
