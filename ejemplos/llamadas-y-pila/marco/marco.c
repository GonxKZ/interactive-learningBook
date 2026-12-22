long doble(long x);

long suma_dobles(const long *v, long n) {
    long total = 0;
    for (long i = 0; i < n; i++) total += doble(v[i]);
    return total;
}
