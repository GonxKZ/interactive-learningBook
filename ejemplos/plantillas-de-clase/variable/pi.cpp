#include <print>
#include <type_traits>

template <typename T>
constexpr T pi = T(3.14159265358979323846L);

template <typename T>
constexpr bool es_largo = sizeof(T) >= 8;

int main() {
    std::println("{:.12f}", pi<float>);
    std::println("{:.12f}", pi<double>);
    std::println("{}", pi<int>);
    std::println("{} {}", es_largo<char>, es_largo<double>);
    std::println("{} {}", std::is_integral_v<char>, std::is_integral_v<double>);
}
