#include <cstdarg>
#include <print>

int sumar_como_en_c(int cuantos, ...) {
    va_list resto;
    va_start(resto, cuantos);
    int total = 0;
    for (int i = 0; i < cuantos; ++i) total += va_arg(resto, int);
    va_end(resto);
    return total;
}

template <typename... Ts>
auto sumar(Ts... valores) {
    std::println("{} valores", sizeof...(valores));
    return (valores + ...);
}

template <typename... Ts>
auto sumar_dobles(Ts... valores) {
    return sumar(2 * valores...);
}

int main() {
    std::println("{}", sumar_como_en_c(3, 10, 20, 30));
    std::println("{}", sumar(10, 20.5, 30L));
    std::println("{}", sumar_dobles(1, 2));
    try {
        throw 7;
    } catch (...) {
        std::println("lo que sea");
    }
}
