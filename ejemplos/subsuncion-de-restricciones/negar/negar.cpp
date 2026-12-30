#include <concepts>
#include <print>

template <typename T>
concept NoEntero = !std::integral<T>;

#ifdef CON_NOMBRE
template <typename T> requires NoEntero<T>
void ver(T) { std::println("no es un entero"); }

template <typename T> requires (NoEntero<T> && std::floating_point<T>)
void ver(T) { std::println("tiene coma"); }
#else
template <typename T> requires (!std::integral<T>)
void ver(T) { std::println("no es un entero"); }

template <typename T> requires (!std::integral<T> && std::floating_point<T>)
void ver(T) { std::println("tiene coma"); }
#endif

int main() { ver(2.5); }
