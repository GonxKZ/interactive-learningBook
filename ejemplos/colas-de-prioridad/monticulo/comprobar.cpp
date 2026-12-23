#include <cstdio>
#include <random>
#include <set>

#include "monticulo.hpp"

int main() {
    std::mt19937 azar(1964);
    Monticulo<int> m;
    std::multiset<int> cierto;
    long sacados = 0;
    for (int i = 0; i < 200'000; ++i) {
        if (cierto.empty() || azar() % 5 < 3) {
            const int x = int(azar() % 5000);
            m.meter(x);
            cierto.insert(x);
        } else {
            if (m.sacar() != *cierto.begin()) return std::puts("MAL: no ha salido el menor"), 1;
            cierto.erase(cierto.begin());
            ++sacados;
        }
        if (i % 500 == 0 && !m.cumple()) return std::puts("MAL: hay un hijo menor que su padre"), 1;
    }
    std::printf("doscientas mil operaciones, y las %ld veces ha salido el menor\n", sacados);
}
