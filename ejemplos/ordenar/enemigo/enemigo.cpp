#include <algorithm>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

// region: enemigo
/** Hace el peor array para quien ordena. Una casilla no tiene número hasta que no queda más remedio que dárselo. */
template <class Ordenar>
std::vector<int> fabricar(int n, Ordenar ordenar) {
    const int sin_decidir = n;
    std::vector<int> valor(n, sin_decidir), casillas(n);
    std::iota(casillas.begin(), casillas.end(), 0);
    int siguiente = 0, sospechosa = 0;
    ordenar(casillas, [&](int a, int b) {
        if (valor[a] == sin_decidir && valor[b] == sin_decidir) valor[a == sospechosa ? a : b] = siguiente++;
        if (valor[a] == sin_decidir) sospechosa = a;
        else if (valor[b] == sin_decidir) sospechosa = b;
        return valor[a] < valor[b];
    });
    return valor;
}
// endregion

/** La partición de la biblioteca, llamada por su nombre interno, y nada que la vigile. */
template <class Menor>
void solo_quicksort(std::vector<int>::iterator primero, std::vector<int>::iterator ultimo, Menor menor) {
    const auto compara = __gnu_cxx::__ops::__iter_comp_iter(menor);
    while (ultimo - primero > 16) {
        const auto corte = std::__unguarded_partition_pivot(primero, ultimo, compara);
        if (ultimo - corte < corte - primero) {
            solo_quicksort(corte, ultimo, menor);
            ultimo = corte;
        } else {
            solo_quicksort(primero, corte, menor);
            primero = corte;
        }
    }
}

template <class Ordenar>
long contar(std::vector<int> v, Ordenar ordenar) {
    long comparaciones = 0;
    ordenar(v, [&](int a, int b) { return ++comparaciones, a < b; });
    return comparaciones;
}

int main() {
    const auto biblioteca = [](std::vector<int>& v, auto menor) { std::sort(v.begin(), v.end(), menor); };
    const auto sin_vigilar = [](std::vector<int>& v, auto menor) {
        solo_quicksort(v.begin(), v.end(), menor);
        std::__final_insertion_sort(v.begin(), v.end(), __gnu_cxx::__ops::__iter_comp_iter(menor));
    };

    std::puts("              al azar                    hecho para él");
    std::puts("      n    quicksort  std::sort      quicksort  std::sort");
    std::mt19937 azar(5);
    for (int n : {1000, 4000, 16'000, 64'000}) {
        std::vector<int> al_azar(n);
        std::iota(al_azar.begin(), al_azar.end(), 0);
        std::shuffle(al_azar.begin(), al_azar.end(), azar);
        std::printf("%7d %12ld %10ld %14ld %10ld\n", n, contar(al_azar, sin_vigilar), contar(al_azar, biblioteca),
                    contar(fabricar(n, sin_vigilar), sin_vigilar), contar(fabricar(n, biblioteca), biblioteca));
    }
}
