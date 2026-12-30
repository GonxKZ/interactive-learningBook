constexpr int factorial(int n) {
    int total = 1;
    for (int i = 2; i <= n; ++i) total *= i;
    return total;
}

int corriente() {
    int vidas = factorial(10);
    return vidas;
}

int exigida() {
    constexpr int vidas = factorial(10);
    return vidas;
}
