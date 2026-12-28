#include <print>
#include <type_traits>

#ifdef CON_NOMBRE
template <typename T>
concept Entero = std::is_integral_v<T>;

template <typename T>
    requires Entero<T>
void ver(T) { std::println("entero"); }

template <typename T>
    requires (Entero<T> && std::is_signed_v<T>)
void ver(T) { std::println("entero con signo"); }
#else
template <typename T>
    requires std::is_integral_v<T>
void ver(T) { std::println("entero"); }

template <typename T>
    requires (std::is_integral_v<T> && std::is_signed_v<T>)
void ver(T) { std::println("entero con signo"); }
#endif

int main() { ver(1); }
