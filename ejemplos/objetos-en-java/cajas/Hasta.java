public class Hasta {
    public static void main(String[] args) {
        // region: uso
        int n = 0;
        while (Integer.valueOf(n) == Integer.valueOf(n)) {
            n++;
        }
        System.out.println("hasta el " + (n - 1));
        // endregion
    }
}
