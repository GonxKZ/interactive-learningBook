#include <cmath>
#include <limits>
#include <optional>
#include <print>

std::optional<int> a_entero(double x) {
    constexpr double menor = std::numeric_limits<int>::min();
    constexpr double mayor = std::numeric_limits<int>::max();
    double sin_decimales = std::trunc(x);
    if (!(sin_decimales >= menor && sin_decimales <= mayor)) return {};
    return static_cast<int>(sin_decimales);
}

int main() {
    double const nada = std::numeric_limits<double>::quiet_NaN();
    for (double x : {3.9, -3.9, 2147483647.5, 3e10, nada}) {
        if (auto n = a_entero(x)) std::println("{} -> {}", x, *n);
        else std::println("{} no cabe", x);
    }
}
