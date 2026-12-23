public class Media {
    // region: media
    static int media(int suma, int cuantos) {
        try {
            return suma / cuantos;
        } catch (ArithmeticException e) {
            return -1;
        }
    }
    // endregion

    // region: main
    public static void main(String[] args) {
        System.out.println(100 + media(7, 0));
        System.out.println(100 + mitad(null));
    }

    static int mitad(int[] datos) {
        return datos.length / 2;
    }
    // endregion
}
