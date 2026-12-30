constexpr int f(int n) {
    int suma = 0;
    for (int i = 1; i <= n; ++i) suma += i;
    return suma;
}
static_assert(f(4) == 10, "");
