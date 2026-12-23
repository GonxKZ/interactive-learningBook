// Cuatrocientas mil búsquedas en el árbol colocado como se le diga.
#include "orden.hpp"
#include <cstdio>
#include <cstdlib>

__attribute__((noinline)) long
buscando(const Arbol& arbol, const std::vector<int>& claves) {
    long suma = 0;
    for (int clave : claves)
        suma += busca(arbol.nodos.data(), arbol.raiz, clave) >= 0;
    return suma;
}

int main(int cuantos, char** palabras) {
    if (cuantos < 3) return 1;
    int alto = std::atoi(palabras[2]);
    Arbol arbol = planta(palabras[1], alto);
    std::mt19937 azar{7};
    std::vector<int> claves(400'000);
    for (int& clave : claves)
        clave = 2 * int(azar() % ((1u << alto) - 1)) + 1;
    std::printf("%ld encontradas\n", buscando(arbol, claves));
}
