public class Tablas {
    public static void main(String[] args) {
        // region: uso
        System.out.println("new int[2000]:    " + Medida.bytes(() -> new int[2000]));
        System.out.println("new int[2][1000]: " + Medida.bytes(() -> new int[2][1000]));
        System.out.println("new int[1000][2]: " + Medida.bytes(() -> new int[1000][2]));
        // endregion
    }
}
