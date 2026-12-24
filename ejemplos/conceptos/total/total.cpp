#include <concepts>
#include <print>
#include <vector>

template <typename T>
concept Sumable = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
};

#ifdef CON_CONCEPTO
template <Sumable T>
#else
template <typename T>
#endif
T total(std::vector<T> const& v) {
    T suma{};
    for (T const& uno : v) suma = suma + uno;
    return suma;
}

struct Compra { int euros; };

int main() {
    std::println("{}", total(std::vector{5, 20, 12}));
#ifdef COMPRAS
    std::vector<Compra> compras{{5}, {20}};
    total(compras);
#endif
}
