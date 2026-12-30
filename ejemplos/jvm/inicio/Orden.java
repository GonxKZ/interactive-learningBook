public class Orden {
    // region: orden
    static int antes = mira();
    static int cinco = 5;
    static int despues = mira();

    static int mira() { return cinco; }
    // endregion

    public static void main(String[] args) {
        System.out.println("antes vale " + antes + ", y despues, " + despues);
    }
}
