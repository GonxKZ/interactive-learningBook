public class Enteros {
    public static void main(String[] args) {
        for (int n = 127; n <= 128; n++) {
            Integer a = n;
            Integer b = n;
            System.out.println(n + " equals " + a.equals(b) + " == " + (a == b));
        }
    }
}
