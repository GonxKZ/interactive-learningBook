public class Cortar {
    // region: corta
    static String corta(String titulo, int hasta) {
        if (titulo.length() <= hasta) {
            return titulo;
        }
        return titulo.substring(0, hasta);
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        String titulo = "Solfeo en 𝄞";
        System.out.println("[" + corta(titulo, 11) + "]");
        // endregion
    }
}
