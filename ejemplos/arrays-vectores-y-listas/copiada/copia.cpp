#include <algorithm>
#include <list>
#include <print>
#include <random>
#include "medir.hpp"

// region: sumar
template <class Secuencia>
long sumar(const Secuencia& numeros) {
    long suma = 0;
    for (long x : numeros) suma += x;
    return suma;
}
// endregion

template <class Secuencia>
void medir(const char* nombre, const Secuencia& numeros) {
    double mejor = 1e18;
    long suma = 0;
    for (int vez = 0; vez < 7; ++vez) {
        const auto antes = ciclos();
        suma = sumar(numeros);
        usar(suma);
        mejor = std::min(mejor, double(ciclos() - antes));
    }
    std::println("{:<16} suma {}  {:7.1f} ciclos por número",
                 nombre, suma, mejor / numeros.size());
}

int main() {
    fijar();
    std::mt19937_64 azar(6);
    std::list<long> lista;
    for (int i = 0; i < 2'000'000; ++i) lista.push_back(azar() % 1000);
    lista.sort();
    // region: copiar
    const std::list<long> copia(lista.begin(), lista.end());
    // endregion

    medir("lista ordenada", lista);
    medir("su copia", copia);
}
