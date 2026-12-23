public class Fijo {
    public static void main(String[] args) {
        // region: uso
        String nota = "sol";
        String so = "so";
        final String fijo = "so";
        System.out.println(nota == so + "l");
        System.out.println(nota == fijo + "l");
        // endregion
    }
}
