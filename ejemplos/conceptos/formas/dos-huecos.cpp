#include <concepts>
#include <print>

template <std::integral T>
T suma_t(T a, T b) { return a + b; }

auto suma_auto(std::integral auto a, std::integral auto b) {
    return a + b;
}

int main() {
#ifdef CON_T
    std::println("{}", suma_t(1, 2L));
#endif
    std::println("{}", suma_auto(1, 2L));
}
