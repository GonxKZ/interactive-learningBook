#include <algorithm>
#include <cstdio>
#include <random>
#include <string>

#include "eytzinger.hpp"

std::string en_binario(std::size_t k) {
    std::string s;
    for (; k; k /= 2) s.insert(s.begin(), char('0' + k % 2));
    return s;
}

void seguir(const Eytzinger& e, int x) {
    std::printf("\nbuscar el %d\n", x);
    const auto& t = e.casillas();
    std::size_t k = 1;
    while (k < t.size()) {
        const bool derecha = t[k] < x;
        std::printf("  casilla %2zu, un %2d, a la %s\n", k, t[k], derecha ? "derecha" : "izquierda");
        k = 2 * k + derecha;
    }
    const std::size_t r = e.buscar(x);
    std::printf("  acaba en %zu, que es %s. Sin los unos del final y el cero de antes, %s\n", k, en_binario(k).c_str(),
                r ? en_binario(r).c_str() : "nada");
    if (r) std::printf("  casilla %zu, el %d\n", r, t[r]);
    else std::puts("  no hay ninguna");
}

int main() {
    std::vector<int> claves;
    for (int c = 2; c <= 30; c += 2) claves.push_back(c);
    const Eytzinger e(claves);
    std::printf("en orden ");
    for (int c : claves) std::printf(" %2d", c);
    std::printf("\ncolocado ");
    for (std::size_t k = 1; k < e.casillas().size(); ++k) std::printf(" %2d", e.casillas()[k]);
    std::puts("");
    seguir(e, 12);
    seguir(e, 13);
    seguir(e, 31);

    std::mt19937 azar(1590);
    for (int vez = 0; vez < 2'000; ++vez) {
        std::vector<int> v(azar() % 300);
        for (int& c : v) c = int(azar() % 500);
        std::ranges::sort(v);
        const Eytzinger otro(v);
        for (int x = -1; x <= 500; ++x) {
            const auto debe = std::ranges::lower_bound(v, x);
            const std::size_t k = otro.buscar(x);
            if ((k == 0) != (debe == v.end()) || (k && otro.casillas()[k] != *debe)) {
                std::puts("MAL");
                return 1;
            }
        }
    }
    std::puts("\n2000 arrays al azar, y siempre lo mismo que lower_bound");
}
