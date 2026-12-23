#include <print>

template <typename T, typename... Ts>
void lista(T const& primero, Ts const&... resto) {
    std::print("{}", primero);
    (std::print(", {}", resto), ...);
    std::println("");
}

int main() {
    lista(7, 2.5, "hola");
    lista(7);
}
