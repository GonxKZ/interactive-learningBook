#include <cstdio>
#include <set>
#include <vector>

#include "arbol.hpp"

int main() {
    std::mt19937_64 azar(2026);
    // region: probar
    Contado t;
    std::set<Clave> distintas;
    long preguntas = 0;
    for (int vuelta = 0; vuelta < 200; ++vuelta) {
        for (int i = 0; i < 20; ++i)
            if (const Clave k = azar() % 100'000; distintas.insert(k).second) t.insertar(k);
        const std::vector<Clave> orden(distintas.begin(), distintas.end());
        for (std::size_t i = 0; i < orden.size(); ++i, preguntas += 2)
            if (t.kesima(i) != orden[i] || t.menores(orden[i]) != i) return std::puts("no coincide"), 1;
    }
    // endregion
    std::printf("%ld preguntas, y las respuestas son las de un vector ordenado\n", preguntas);
    std::printf("claves en el árbol             %6lu\n", cuantas(t.raiz));
    std::printf("la que está en medio           %6lu\n", t.kesima(cuantas(t.raiz) / 2));
    std::printf("menores que 25000              %6lu\n", t.menores(25'000));
    std::printf("entre 25000 y 50000            %6lu\n", t.menores(50'000) - t.menores(25'000));
}
