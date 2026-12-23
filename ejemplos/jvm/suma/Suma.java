public class Suma {
    // region: suma
    static int suma(int a, int b) {
        int c = a + b;
        if (c > 10) c -= 10;
        return c;
    }
    // endregion

    public static void main(String[] args) {
        System.out.println(suma(7, 8));
    }
}
