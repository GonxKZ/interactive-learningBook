#include <print>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

template <typename T, typename = void>
struct TieneClear : std::false_type {};
template <typename T>
struct TieneClear<T, std::void_t<decltype(std::declval<T&>().clear())>> : std::true_type {};

template <typename T>
void vaciar(T& x) {
    if constexpr (TieneClear<T>::value) x.clear();
    else x = T{};
}

template <typename T>
void vaciar_hoy(T& x) {
    if constexpr (requires { x.clear(); }) x.clear();
    else x = T{};
}

int main() {
    std::vector notas{7, 9};
    int n = 7;
    vaciar(notas), vaciar(n);
    std::println("{} {}", notas, n);
    std::println("{} {}", TieneClear<std::string>::value, TieneClear<double>::value);

    std::string s = "hola";
    vaciar_hoy(s);
    std::println("[{}]", s);
}
