double potencia(double x, int n) {
    if (n == 0) return 1;
    if (n % 2 == 0) {
        double mitad = potencia(x, n / 2);
        return mitad * mitad;
    }
    return x * potencia(x, n - 1);
}

double a_la_diez(double x) { return potencia(x, 10); }
