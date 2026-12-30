class Suma {
    static long suma(long n) {
        long s = 0;
        for (long i = 0; i < n; i++) s = s + i * i;
        return s;
    }
    public static void main(String[] argumentos) {
        System.out.println(suma(1000));
    }
}
