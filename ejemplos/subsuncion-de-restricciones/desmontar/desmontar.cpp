#include <print>
#include <type_traits>
template <typename T> concept Mediano = sizeof(T) <= 8;
template <typename T>
concept Entero = std::is_integral_v<T>;
template <typename T>
concept ConComa = std::is_floating_point_v<T>;
template <typename T>
concept Numero = Entero<T> || ConComa<T>;
template <typename T>
concept Corto = CORTO;

// En cada situación cambia la línea 11, la 16 o la 18, y lo que pone en ella se
// da con `-D`.

OTRA { std::println("la otra"); }
void ver(Corto auto) { std::println("la de Corto"); }
int main() { ver(CON); }
