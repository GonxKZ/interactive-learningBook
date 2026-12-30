public class UnaVez {
    public static void main(String[] args) {
        // region: bucle
        long total = 0;
        for (int i = 0; i < 100_000_000; i++) total += i % 7;
        System.out.println(total);
        // endregion
    }
}
