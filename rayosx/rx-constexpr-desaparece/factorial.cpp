constexpr int factorial(int n) {
    int total = 1;
    for (int i = 2; i <= n; ++i) total *= i;
    return total;
}

int con_dato(int n) { return factorial(n); }

int suelta() { return factorial(10); }

constexpr int exigida = factorial(10);
int usar() { return exigida; }
