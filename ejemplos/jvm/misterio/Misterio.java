public class Misterio {
    static int misterio(int a, int b) {
        while (b != 0) {
            int c = a % b;
            a = b;
            b = c;
        }
        return a;
    }

    public static void main(String[] args) {
        System.out.println(misterio(462, 1071));
    }
}
