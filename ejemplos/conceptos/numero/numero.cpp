#include <concepts>
#include <print>
#include <string>
#include <vector>

template <typename T>
concept Numero = std::regular<T> && requires(T a, T b) {
    { a + b } -> std::convertible_to<T>;
    { a - b } -> std::convertible_to<T>;
    { a * b } -> std::convertible_to<T>;
    { a / b } -> std::convertible_to<T>;
    { a += b } -> std::same_as<T&>;
    { a -= b } -> std::same_as<T&>;
    T{0};
};

template <Numero T>
T total(std::vector<T> const& v) {
    T suma{0};
    for (T const& uno : v) suma += uno;
    return suma;
}

static_assert(Numero<int> && Numero<double> && Numero<short>);
static_assert(!Numero<std::string> && !Numero<int*>);

int main() {
    std::println("{}", total(std::vector{0.5, 2.0, 1.25}));
#ifdef TEXTOS
    std::vector<std::string> nombres{"Ana", "Luis"};
    std::println("{}", total(nombres));
#endif
}
