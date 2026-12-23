#include <print>
#include <tuple>

template <typename T>
int sumar(T const& tupla) {
    auto [...n] = tupla;
    return (0 + ... + n);
}

int main() {
    std::println("{}", sumar(std::tuple(1, 2, 3)));
}
