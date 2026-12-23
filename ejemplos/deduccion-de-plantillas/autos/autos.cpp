#include <print>
#include <type_traits>

auto sumar(auto a, auto b) { return a + b; }

template <typename T, typename U>
auto lo_mismo(T a, U b) { return a + b; }

template <typename T>
auto una_sola(T a, T b) { return a + b; }

int main() {
    std::println("{} {}", sumar(1, 2.5), lo_mismo(1, 2.5));
    static_assert(std::is_same_v<decltype(sumar(1, 2.5)), double>);
#ifdef UNA
    std::println("{}", una_sola(1, 2.5));
#endif
}
