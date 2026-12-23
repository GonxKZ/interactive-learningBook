#include <print>

constexpr int juntar(int x, int y) { return 10 * x + y; }

constexpr int probar() {
    int i = 1;
    return juntar(++i, ++i);
}

int main() {
    constexpr int al_compilar = probar();
    std::println("{} {}", al_compilar, probar());
}
