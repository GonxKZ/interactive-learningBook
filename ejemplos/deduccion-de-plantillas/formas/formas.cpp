#include "nombre.hpp"
#include <cstddef>
#include <print>
#include <vector>

template <typename T> void tal_cual(T) { std::println("T            {}", nombre<T>()); }
template <typename T> void puntero(T*) { std::println("T*           {}", nombre<T>()); }
template <typename T> void lista(std::vector<T> const&) { std::println("vector<T>    {}", nombre<T>()); }
template <typename T, std::size_t N>
void array(T (&)[N]) { std::println("T (&)[N]     {}, {}", nombre<T>(), N); }
template <typename T, typename U>
void funcion(T (*)(U)) { std::println("T (*)(U)     {}, {}", nombre<T>(), nombre<U>()); }
template <template <typename> class C, typename T>
void cualquiera(C<T> const&) { std::println("C<T>         {}", nombre<T>()); }

double mitad(int n) { return n / 2.0; }

int main() {
    int notas[]{7, 9, 4};
    tal_cual(2.5);
    puntero(&notas[0]);
    lista(std::vector<std::vector<int>>{});
    array(notas);
    funcion(mitad);
    cualquiera(std::vector<char>{});
#ifdef NO_ENCAJA
    puntero(2.5);
#endif
}
