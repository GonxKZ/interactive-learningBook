#include <print>
#include <string>
#include <type_traits>

template <typename T>
struct EsPuntero : std::false_type {};
template <typename T>
struct EsPuntero<T*> : std::true_type {};

template <typename T>
constexpr bool es_puntero = EsPuntero<T>::value;

int main() {
    std::println("{} {}", es_puntero<int>, es_puntero<int*>);
    std::println("{}", std::is_integral<int>::value);
    std::println("{}", std::is_integral_v<double>);
    std::println("{}", std::is_copy_constructible_v<std::string>);
    std::println("{}", std::is_same_v<int, signed int>);
}
