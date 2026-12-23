constexpr int contar(int n) {
    int veces;
    while (n > 0) { n /= 10; ++veces; }
    return veces;
}
constexpr int cifras = contar(2026);
