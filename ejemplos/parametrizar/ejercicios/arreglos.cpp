#include <print>

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

template <typename A, typename B>
auto maximo_mezclado(A a, B b) {
    return a < b ? b : a;
}

int main() {
    int n = 3;
    std::println("{}", maximo<double>(n, 2.5));
    std::println("{}", maximo(static_cast<double>(n), 2.5));
    std::println("{}", maximo_mezclado(n, 2.5) / 2);
}
