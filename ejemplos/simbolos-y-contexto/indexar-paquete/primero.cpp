#include <print>

template <typename... Ts>
using Primero = Ts...[0];

template <typename... Ts>
auto ultimo(Ts... valores) {
    return valores...[sizeof...(valores) - 1];
}

int main() {
    Primero<int, const char*, double> n = 7;
    std::println("{} {}", n, ultimo(7, "ocho", 9.5));
}
