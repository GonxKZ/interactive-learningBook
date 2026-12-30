public class Repasa {
    public static void main(String[] args) {
        // region: uso
        var obras = new String[200_000];
        for (int i = 0; i < obras.length; i++) {
            obras[i] = ("obra " + i).intern();
        }
        System.gc();
        // endregion
        System.out.println(obras[0]);
    }
}
