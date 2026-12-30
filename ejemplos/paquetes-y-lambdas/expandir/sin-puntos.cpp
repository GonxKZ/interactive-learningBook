int doble(int n) { return 2 * n; }

template <typename... Ts>
int probar(Ts... n) {
    return doble(n);
}

int main() { return probar(1); }
