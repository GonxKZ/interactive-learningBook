#include <cstdio>
#include <random>

#include "colas.hpp"
#include "contada.hpp"
#include "monticulo.hpp"

// region: ordenar
template <class Cola, class T>
void ordenar(std::vector<T>& v) {
    Cola cola;
    for (const T& x : v) cola.meter(x);
    for (T& x : v) x = cola.sacar();
}
// endregion

template <class Cola>
void probar(const char* nombre, std::vector<Contada> v) {
    Contada::a_cero();
    ordenar<Cola>(v);
    const long c = Contada::comparaciones, m = Contada::movimientos;
    const bool bien = std::is_sorted(v.begin(), v.end());
    std::printf("%s %6zu %12ld %12ld%s\n", nombre, v.size(), c, m, bien ? "" : "  MAL");
}

int main() {
    std::printf("cola      números comparaciones  movimientos\n");
    for (const int n : {1000, 10'000}) {
        std::mt19937 azar(6006);
        std::vector<Contada> v(static_cast<std::size_t>(n));
        for (Contada& x : v) x.valor = int(azar() >> 1);
        probar<Revuelta<Contada>>("revuelta  ", v);
        probar<Ordenada<Contada>>("ordenada  ", v);
        probar<Monticulo<Contada>>("montículo ", v);
    }
}
