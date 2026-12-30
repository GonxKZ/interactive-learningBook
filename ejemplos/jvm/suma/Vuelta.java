public class Vuelta {
    // region: suma
    static int suma(int a, int b) {
        do {
            int c = a + b;
            a = c;
        } while (a <= b);
        return a;
    }
    // endregion

    public static void main(String[] args) {
        System.out.println(suma(2, 3));
    }
}
