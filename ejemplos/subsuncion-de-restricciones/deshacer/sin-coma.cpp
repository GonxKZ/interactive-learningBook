#include <print>
#include <type_traits>

template <typename T>
concept Entero = std::is_integral_v<T>;
template <typename T>
concept ConComa = std::is_floating_point_v<T>;
template <typename T>
concept Numero = Entero<T> || ConComa<T>;
template <typename T>
concept Corto = Numero<T> && !ConComa<T> && (sizeof(T) <= 4);

void ver(Entero auto) { std::println("la de Entero"); }
void ver(Corto auto) { std::println("la de Corto"); }

int main() { ver(7); }
