public class Enteros {
    // region: corta
    static String corta(String titulo, int hasta) {
        if (titulo.codePointCount(0, titulo.length()) <= hasta) {
            return titulo;
        }
        return titulo.substring(0, titulo.offsetByCodePoints(0, hasta));
    }
    // endregion

    public static void main(String[] args) {
        String titulo = "Solfeo en 𝄞";
        System.out.println("[" + corta(titulo, 11) + "]");
        System.out.println("[" + corta(titulo, 10) + "]");
        System.out.println("[" + corta("𝄞𝄞𝄞", 2) + "]");
    }
}
