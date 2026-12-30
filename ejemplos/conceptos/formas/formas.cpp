#include <concepts>
#include <print>

template <typename T>
    requires std::integral<T>
T doble_a(T n) { return 2 * n; }

template <typename T>
T doble_b(T n) requires std::integral<T> { return 2 * n; }

template <std::integral T>
T doble_c(T n) { return 2 * n; }

auto doble_d(std::integral auto n) { return 2 * n; }

int main() {
    std::println("{} {} {} {}", doble_a(7), doble_b(7), doble_c(7),
                 doble_d(7));
    std::integral auto resto = doble_a(7) % 4;
    std::println("{}", resto);
#ifdef CON_DOUBLE
    std::integral auto mitad = doble_a(7) / 4.0;
#endif
}
