public class Edades {
    // region: vida
    static byte[][] ultimos = new byte[1024][];
    static byte[][] quedan = new byte[3000][];

    public static void main(String[] args) {
        for (int i = 0; i < 3_000_000; i++) {
            ultimos[i % 1024] = new byte[48];
            if (i % 1000 == 0) quedan[i / 1000] = new byte[1008];
        }
        System.out.println(quedan.length + " siguen");
    }
    // endregion
}
