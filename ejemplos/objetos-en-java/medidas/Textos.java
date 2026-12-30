public class Textos {
    public static void main(String[] args) {
        // region: uso
        char[] uno = "a".toCharArray();
        char[] muchos = "a".repeat(1000).toCharArray();
        System.out.println(Medida.bytes(() -> new String(uno)));
        System.out.println(Medida.bytes(() -> new String(muchos)));
        // endregion
    }
}
