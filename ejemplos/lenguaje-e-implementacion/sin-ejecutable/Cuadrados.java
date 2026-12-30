public class Cuadrados {
    static long cuadrados(long n) {
        long s = 0;
        for (long i = 0; i < n; i++) s += i * i;
        return s;
    }

    public static void main(String[] args) {
        System.out.println(cuadrados(1000));
    }
}
