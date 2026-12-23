class Suma {
    static long cuadrados(long hasta) {
        long s = 0;
        for (long i = 1; i < hasta; i++) s = s + i * i;
        return s;
    }
}
