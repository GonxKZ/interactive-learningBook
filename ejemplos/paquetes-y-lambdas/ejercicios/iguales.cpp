#include <print>

template <typename T, typename... Ts>
bool todos_iguales(T const& primero, Ts const&... resto) {
    return (... && (primero == resto));
}

int main() {
    std::println("{}", todos_iguales(3, 3, 3.0));
    std::println("{}", todos_iguales(3, 3, 4));
    std::println("{}", todos_iguales(3));
}
