#include <iostream>
#include <type_traits>
#include <utility>
#include <vector>

template <typename T, typename = void>
struct Escribible : std::false_type {};
template <typename T>
struct Escribible<T, std::void_t<decltype(std::declval<std::ostream&>() << std::declval<T const&>())>>
    : std::true_type {};

template <typename T>
void contar(T const& x) {
    if constexpr (Escribible<T>::value) std::cout << x << '\n';
    else std::cout << "(no se puede escribir)\n";
}

int main() {
    contar(7);
    contar("hola");
    contar(std::vector{7, 9});
}
