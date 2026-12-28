public class Compara {
    // region: compara
    static int compara(Comparable una, Object otra) {
        return una.compareTo(otra);
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        Caja<Integer> eniac = new Caja<>(1945);
        System.out.println(compara(eniac, new Caja<>(1949)));
        compara(eniac, "EDSAC");
        // endregion
    }
}
