#include <print>
#include <type_traits>

template <typename T>
concept Entero = std::is_integral_v<T>;
template <typename T>
concept Corto = Entero<T> && (sizeof(T) <= 4);

template <typename T, typename U>
    requires Corto<T>
void ver(T, U) { std::println("corto el primero"); }

template <typename T, typename U>
    requires Entero<CUAL>
void ver(T, U) { std::println("entero"); }

int main() { ver(7, 8); }
