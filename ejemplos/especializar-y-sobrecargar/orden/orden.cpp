#include <concepts>
#include <print>

template <typename T>
void ver(T) { std::println("T"); }
template <typename T>
void ver(T*) { std::println("T*"); }
template <typename T>
void ver(T const*) { std::println("T const*"); }

template <typename T>
void contar(T) { std::println("cualquiera"); }
template <std::integral T>
void contar(T) { std::println("entero"); }

template <typename T>
void tocar(T) {}
template <typename T>
void tocar(T&) {}

int main() {
    int nota = 7;
    int const fija = 9;
    ver(nota);
    ver(&nota);
    ver(&fija);
    contar(nota);
    contar(2.5);
#ifdef TOCAR
    tocar(nota);
#endif
}
