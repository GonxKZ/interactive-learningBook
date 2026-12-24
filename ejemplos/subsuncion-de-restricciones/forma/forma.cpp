#include <print>
#include <type_traits>

template <typename T>
concept Entero = std::is_integral_v<T>;
template <typename T>
concept ConComa = std::is_floating_point_v<T>;
template <typename T>
concept Numero = Entero<T> || ConComa<T>;
template <typename T>
concept Corto = Numero<T> && (sizeof(T) <= 4);

void ver(Numero auto) { std::println("número"); }
void ver(Corto auto) { std::println("número corto"); }
#ifdef CON_ENTERO
void ver(Entero auto) { std::println("entero"); }
#endif

int main() {
    ver(1.5);
    ver(1.5f);
    ver(7);
}
