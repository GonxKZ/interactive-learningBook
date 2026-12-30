const char *signo(int n) {
    if (n > 0) return "positivo";
    if (n < 0) return "negativo";
    if (n == 0) return "cero";
}
