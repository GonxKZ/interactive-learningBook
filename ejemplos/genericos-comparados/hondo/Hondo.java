record Caja<T>(T dentro) {}

class Hondo {
    static <T> int hondo(int n, T x) {
        if (n == 0) return 0;
        return 1 + hondo(n - 1, new Caja<T>(x));
    }

    public static void main(String[] args) {
        System.out.println(hondo(5, 7));
    }
}
