#include <print>
#include <tuple>

template <typename T>
int sumar(T const& tupla) {
    return std::apply([](auto... n) { return (0 + ... + n); }, tupla);
}

int main() {
    std::println("{}", sumar(std::tuple(1, 2, 3)));
}
