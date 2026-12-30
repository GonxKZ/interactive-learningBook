long reparte(long n) {
    long total = 0, resto = 0, tercio = 0;
    for (long i = 0; i < n; i++) {
        resto = i % 3;
        tercio = i / 3;
        if (resto == 0) total = total + tercio;
    }
    return total;
}
