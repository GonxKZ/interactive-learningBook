constexpr bool es_primo(int n) {
    for (int d = 2; d < n; ++d)
        if (n % d == 0) return false;
    return true;
}

constexpr int cuantos(int n) {
    int hay = 0;
    for (int i = 2; i <= n; ++i) hay += es_primo(i);
    return hay;
}

static_assert(cuantos(400) == 78);
