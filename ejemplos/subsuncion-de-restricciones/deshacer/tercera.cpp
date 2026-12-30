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

void ver(Entero auto) { std::println("la de Entero"); }
void ver(Corto auto) { std::println("la de Corto"); }

template <typename T>
    requires Corto<T> && Entero<T>
void ver(T) { std::println("la que pide las dos cosas"); }

int main() {
    ver(7);
    ver(1.5f);
    ver(7LL);
}
