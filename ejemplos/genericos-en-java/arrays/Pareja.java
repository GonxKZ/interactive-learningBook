public class Pareja {
    // region: pareja
    @SuppressWarnings("unchecked")
    static <T> T[] pareja(T una, T otra) {
        T[] dos = (T[]) new Object[2];
        dos[0] = una;
        dos[1] = otra;
        System.out.println("dentro, un " + dos.getClass().getSimpleName());
        return dos;
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        String[] dos = pareja("ENIAC", "EDSAC");
        // endregion
    }
}
