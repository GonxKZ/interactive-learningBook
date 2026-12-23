#include <print>
#include <string>
#include <type_traits>

template <typename T>
auto valor(T x) {
#ifndef CORRIENTE
    if constexpr (std::is_pointer_v<T>) return *x;
    else return x;
#else
    if (sizeof(T) == 8) return 7;
    else return 7.5;
#endif
}

int main() {
    std::string nombre = "Ana";
    std::println("{} {}", valor(7), valor(&nombre));
}
