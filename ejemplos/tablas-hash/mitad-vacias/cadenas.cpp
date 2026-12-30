#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

// region: tirar
// Tira n claves en n casillas, cada una en la que diga el dado.
std::vector<int> tirar(int n) {
    std::mt19937_64 azar(2026);
    std::uniform_int_distribution<int> casilla(0, n - 1);
    std::vector<int> largo(n);
    for (int i = 0; i < n; ++i) ++largo[casilla(azar)];
    return largo;
}
// endregion

int main() {
    const int n = 1'000'000;
    std::vector<long> casillas_con(32);
    for (int l : tirar(n)) ++casillas_con[l];
    std::puts("claves en la casilla   casillas");
    for (std::size_t l = 0; l < casillas_con.size(); ++l)
        if (casillas_con[l] > 0) std::printf("%20zu %10ld\n", l, casillas_con[l]);
}
