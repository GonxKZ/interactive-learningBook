public class Cambiazo {
    // region: metodo
    static int mira(int numero, Object cosa) {
        return cosa.hashCode();
    }
    // endregion

    public static void main(String[] args) {
        System.out.println(mira(12345678, "hola"));
    }
}
